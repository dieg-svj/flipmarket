import "server-only";
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface PayoutStatus {
  connected: boolean;
  details_submitted: boolean;
  ready: boolean;
  pending_requirements: number;
}

/** Consulta la cuenta en Stripe y guarda su estado (y si la tienda acepta tarjeta). */
export async function syncSellerAccount(s: Stripe, admin: SupabaseClient, userId: string, accountId: string): Promise<PayoutStatus> {
  const acct = await s.accounts.retrieve(accountId);
  const ready = Boolean(acct.details_submitted && acct.charges_enabled && acct.capabilities?.transfers === "active");
  const status: PayoutStatus = {
    connected: true,
    details_submitted: Boolean(acct.details_submitted),
    ready,
    pending_requirements: acct.requirements?.currently_due?.length ?? 0,
  };
  const { error: e1 } = await admin.from("seller_accounts")
    .update({ details_submitted: status.details_submitted, ready, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  const { error: e2 } = await admin.from("stores").update({ card_payments: ready }).eq("owner_id", userId);
  if (e1 || e2) throw new Error((e1 ?? e2)!.message);
  return status;
}

export async function getSellerAccountId(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data } = await admin.from("seller_accounts").select("stripe_account_id").eq("user_id", userId).maybeSingle();
  return data?.stripe_account_id ?? null;
}
