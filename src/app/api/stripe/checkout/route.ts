import { z } from "zod";
import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";
const Body = z.object({ plan: z.enum(["pro", "business"]) });

/** Crea una sesión de Stripe Checkout para suscribirse a PRO o BUSINESS. */
export async function POST(req: Request) {
  const s = stripe();
  if (!s || !serverEnv.stripePricePro || !serverEnv.stripePriceBusiness) return notConfigured("Stripe");
  if (!supabaseAdmin()) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Plan no válido" }, 400);

  let customer = user.stripe_customer_id;
  if (!customer) {
    const c = await s.customers.create({ email: user.email, name: user.full_name, metadata: { user_id: user.id } });
    customer = c.id;
    await supabaseAdmin()!.from("profiles").update({ stripe_customer_id: customer }).eq("id", user.id);
  }
  const price = parsed.data.plan === "pro" ? serverEnv.stripePricePro : serverEnv.stripePriceBusiness;
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price, quantity: 1 }],
    success_url: `${serverEnv.siteUrl}/cuenta/suscripcion?ok=1`,
    cancel_url: `${serverEnv.siteUrl}/cuenta/suscripcion?cancelado=1`,
    client_reference_id: user.id,
    subscription_data: { metadata: { user_id: user.id, plan: parsed.data.plan } },
    metadata: { user_id: user.id, plan: parsed.data.plan, kind: "subscription" },
    allow_promotion_codes: true,
  });
  return json({ url: session.url });
}
