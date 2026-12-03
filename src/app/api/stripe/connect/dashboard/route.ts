import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { getSellerAccountId } from "@/lib/server/connect";

export const dynamic = "force-dynamic";

/** Enlace al panel Express de Stripe del vendedor (saldo, transferencias, datos bancarios). */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s) return notConfigured("Stripe");
  if (!admin) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);
  const accountId = await getSellerAccountId(admin, user.id);
  if (!accountId) return json({ error: "Aún no has activado los cobros." }, 400);
  try {
    const link = await s.accounts.createLoginLink(accountId);
    return json({ url: link.url });
  } catch {
    return json({ error: "Completa primero el alta en Stripe." }, 400);
  }
}
