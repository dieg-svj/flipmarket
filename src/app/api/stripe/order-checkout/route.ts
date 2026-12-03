import { z } from "zod";
import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { getSellerAccountId } from "@/lib/server/connect";
import { serverEnv } from "@/lib/server/env";
import { MIN_CHARGE_CENTS, platformFeeCents } from "@/lib/constants";

export const dynamic = "force-dynamic";
const Body = z.object({ productId: z.string().uuid() });

/**
 * Pago de un producto con tarjeta (Stripe Connect, cargo con destino).
 * El importe sale de la base de datos. El 95 % va al vendedor y la comisión a FLIPMARKET.
 * El producto se marca como vendido en el webhook, de forma atómica.
 */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s) return notConfigured("Stripe");
  if (!admin) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "Inicia sesión para comprar." }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Producto no válido" }, 400);

  const { data: p } = await admin.from("products")
    .select("id,title,price,images,status,stock,owner_id,store:stores(card_payments)")
    .eq("id", parsed.data.productId).maybeSingle();
  if (!p || p.status !== "active" || p.stock <= 0) return json({ error: "Este producto ya no está disponible." }, 409);
  if (p.owner_id === user.id) return json({ error: "No puedes comprar tu propio producto." }, 400);
  const store = (Array.isArray(p.store) ? p.store[0] : p.store) as { card_payments: boolean } | null;
  const destination = await getSellerAccountId(admin, p.owner_id);
  if (!store?.card_payments || !destination) return json({ error: "Este vendedor todavía no acepta pagos con tarjeta." }, 409);

  const amount = Math.round(Number(p.price) * 100);
  if (amount < MIN_CHARGE_CENTS) return json({ error: "El importe mínimo para pagar con tarjeta es 0,50 €." }, 400);
  const fee = platformFeeCents(amount);
  const image = Array.isArray(p.images) && typeof p.images[0] === "string" && /^https:\/\//.test(p.images[0]) ? [p.images[0]] : undefined;

  const session = await s.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: amount, product_data: { name: p.title, images: image } } }],
    shipping_address_collection: { allowed_countries: ["ES"] },
    phone_number_collection: { enabled: true },
    payment_intent_data: {
      application_fee_amount: fee,
      transfer_data: { destination },
      metadata: { kind: "order", product_id: p.id, buyer_id: user.id, seller_id: p.owner_id },
    },
    metadata: { kind: "order", product_id: p.id, buyer_id: user.id, seller_id: p.owner_id, fee_cents: String(fee) },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    success_url: `${serverEnv.siteUrl}/cuenta/pedidos?ok=1&vista=compras`,
    cancel_url: `${serverEnv.siteUrl}/producto/${p.id}`,
  });
  return json({ url: session.url });
}
