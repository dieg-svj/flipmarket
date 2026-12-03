import { z } from "zod";
import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";
const Body = z.object({ campaignId: z.string().uuid() });
const NAMES: Record<string, string> = {
  home_featured: "Destacado en portada", category_priority: "Prioridad en categoría",
  promoted_badge: "Etiqueta promocionado", visibility_boost: "Campaña de visibilidad",
};

/** Pago único de una campaña FLIP ADS. El importe sale de la base de datos, no del cliente. */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s) return notConfigured("Stripe");
  if (!admin) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Campaña no válida" }, 400);

  const { data: c } = await admin.from("campaigns").select("*, product:products(title)").eq("id", parsed.data.campaignId).single();
  if (!c || c.owner_id !== user.id) return json({ error: "Campaña no encontrada" }, 404);
  if (c.status !== "pending_payment") return json({ error: "Esta campaña ya no está pendiente de pago" }, 409);

  const session = await s.checkout.sessions.create({
    mode: "payment",
    customer: user.stripe_customer_id ?? undefined,
    customer_email: user.stripe_customer_id ? undefined : user.email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: c.cost_cents,
        product_data: { name: `FLIP ADS · ${NAMES[c.type]} · ${c.days} días`, description: c.product?.title ?? undefined },
      },
    }],
    success_url: `${serverEnv.siteUrl}/cuenta/promociones?ok=1`,
    cancel_url: `${serverEnv.siteUrl}/cuenta/promociones?cancelado=1`,
    metadata: { kind: "promotion", campaign_id: c.id, user_id: user.id },
  });
  await admin.from("campaigns").update({ stripe_session_id: session.id }).eq("id", c.id);
  return json({ url: session.url });
}
