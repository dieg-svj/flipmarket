import { json, notConfigured, stripe, supabaseAdmin, userFromRequest } from "@/lib/server/clients";
import { getSellerAccountId, syncSellerAccount } from "@/lib/server/connect";

export const dynamic = "force-dynamic";

/** Estado de la cuenta de cobro del vendedor (consultado en Stripe en el momento). */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s) return notConfigured("Stripe");
  if (!admin) return notConfigured("Supabase (service role)");
  const user = await userFromRequest(req);
  if (!user) return json({ error: "No autenticado" }, 401);
  const accountId = await getSellerAccountId(admin, user.id);
  if (!accountId) return json({ connected: false, details_submitted: false, ready: false, pending_requirements: 0 });
  try {
    return json(await syncSellerAccount(s, admin, user.id, accountId));
  } catch {
    return json({ error: "No se pudo consultar la cuenta en Stripe." }, 502);
  }
}
