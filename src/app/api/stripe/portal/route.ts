import { json, notConfigured, stripe, userFromRequest } from "@/lib/server/clients";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

/** Portal de cliente de Stripe: cambiar de plan, método de pago o cancelar. */
export async function POST(req: Request) {
  const s = stripe();
  if (!s) return notConfigured("Stripe");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);
  if (!user.stripe_customer_id) return json({ error: "Aún no tienes una suscripción de pago." }, 400);
  const session = await s.billingPortal.sessions.create({ customer: user.stripe_customer_id, return_url: `${serverEnv.siteUrl}/cuenta/suscripcion` });
  return json({ url: session.url });
}
