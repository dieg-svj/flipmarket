import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { getSellerAccountId } from "@/lib/server/connect";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

/** Crea (si no existe) la cuenta Express del vendedor y devuelve el enlace de alta de Stripe. */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s) return notConfigured("Stripe");
  if (!admin) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);

  const { data: store } = await admin.from("stores").select("id").eq("owner_id", user.id).maybeSingle();
  if (!store) return json({ error: "Crea tu tienda antes de activar los cobros." }, 400);

  let accountId = await getSellerAccountId(admin, user.id);
  if (!accountId) {
    try {
      const acct = await s.accounts.create({
        type: "express",
        country: "ES",
        email: user.email,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        metadata: { user_id: user.id },
      });
      accountId = acct.id;
    } catch (e) {
      const msg = (e as Error).message ?? "";
      if (/connect/i.test(msg) && /sign(ed)? up|enable|platform/i.test(msg)) {
        return json({ error: "Stripe Connect aún no está activado en la cuenta de Stripe de FLIPMARKET.", code: "connect_disabled" }, 503);
      }
      return json({ error: "No se pudo crear la cuenta de cobro en Stripe." }, 502);
    }
    const { error } = await admin.from("seller_accounts").insert({ user_id: user.id, stripe_account_id: accountId });
    if (error) return json({ error: "No se pudo guardar la cuenta de cobro." }, 500);
  }

  const link = await s.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${serverEnv.siteUrl}/cuenta/cobros?reintentar=1`,
    return_url: `${serverEnv.siteUrl}/cuenta/cobros?vuelta=1`,
  });
  return json({ url: link.url });
}
