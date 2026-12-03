import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { json, notConfigured, stripe, supabaseAdmin } from "@/lib/server/clients";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

const planFromPrice = (priceId?: string | null) =>
  priceId === serverEnv.stripePriceBusiness ? "business" : priceId === serverEnv.stripePricePro ? "pro" : null;

/**
 * Webhook de Stripe. Única vía para activar planes y campañas pagadas.
 * Eventos: checkout.session.completed, customer.subscription.updated/deleted, invoice.paid/payment_failed
 */
export async function POST(req: Request) {
  const s = stripe();
  const admin = supabaseAdmin();
  if (!s || !serverEnv.stripeWebhookSecret) return notConfigured("Stripe webhook");
  if (!admin) return notConfigured("Supabase (service role)");

  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(raw, sig ?? "", serverEnv.stripeWebhookSecret);
  } catch {
    return json({ error: "Firma no válida" }, 400);
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.kind === "order" && session.payment_status === "paid") {
        const r = await handleOrder(s, admin, session);
        if (r) return r;
        break;
      }
      if (session.metadata?.kind === "promotion" && session.payment_status === "paid") {
        const cid = session.metadata.campaign_id;
        const { data: c } = await admin.from("campaigns").select("days,status").eq("id", cid).single();
        if (c && c.status === "pending_payment") {
          const start = new Date();
          await admin.from("campaigns").update({
            status: "active", starts_at: start.toISOString(), ends_at: new Date(start.getTime() + c.days * 86400000).toISOString(),
          }).eq("id", cid);
          await admin.from("payments").upsert({
            user_id: session.metadata.user_id, kind: "promotion", amount_cents: session.amount_total ?? 0,
            currency: session.currency ?? "eur", status: "paid", description: "FLIP ADS", stripe_id: session.id,
          }, { onConflict: "stripe_id" });
        }
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.user_id;
      const plan = planFromPrice(sub.items.data[0]?.price?.id);
      const active = ["active", "trialing"].includes(sub.status);
      const periodEnd = (sub.items.data[0] as any)?.current_period_end ?? (sub as any).current_period_end;
      const patch = {
        plan: event.type === "customer.subscription.deleted" || !active || !plan ? "free" : plan,
        plan_status: event.type === "customer.subscription.deleted" ? "canceled" : sub.status,
        stripe_subscription_id: sub.id,
        cancel_at_period_end: sub.cancel_at_period_end,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      };
      const q = admin.from("profiles").update(patch);
      const { error } = await (userId ? q.eq("id", userId) : q.eq("stripe_customer_id", sub.customer as string));
      // Si no se pudo guardar, devolvemos 500 para que Stripe reintente el aviso.
      if (error) { console.error("webhook: no se pudo actualizar el plan", error.message); return json({ error: "No se pudo guardar" }, 500); }
      break;
    }
    case "invoice.paid":
    case "invoice.payment_failed": {
      const inv = event.data.object as Stripe.Invoice;
      const { data: prof } = await admin.from("profiles").select("id").eq("stripe_customer_id", inv.customer as string).single();
      if (prof) {
        await admin.from("payments").upsert({
          user_id: prof.id, kind: "subscription", amount_cents: inv.amount_paid || inv.amount_due, currency: inv.currency,
          status: event.type === "invoice.paid" ? "paid" : "failed", description: inv.lines.data[0]?.description ?? "Suscripción", stripe_id: inv.id,
        }, { onConflict: "stripe_id" });
      }
      break;
    }
  }
  return json({ received: true });
}

/** Pedido pagado con tarjeta: reserva la unidad y registra el pedido de forma atómica (idempotente). */
async function handleOrder(s: Stripe, admin: SupabaseClient, session: Stripe.Checkout.Session): Promise<Response | void> {
  const m = session.metadata!;
  const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  const ship = ((session as any).collected_information?.shipping_details ?? (session as any).shipping_details ?? null) as
    { name?: string; address?: Stripe.Address } | null;
  const a = ship?.address;
  const address = a ? [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), a.state, a.country].filter(Boolean).join(", ") : "";
  const phone = session.customer_details?.phone ? ` · Tel. ${session.customer_details.phone}` : "";

  const { data: status, error } = await admin.rpc("record_order", {
    p_session: session.id, p_payment_intent: pi, p_product: m.product_id, p_buyer: m.buyer_id, p_seller: m.seller_id,
    p_amount: session.amount_total ?? 0, p_fee: Number(m.fee_cents ?? 0), p_currency: session.currency ?? "eur",
    p_email: session.customer_details?.email ?? "", p_ship_name: ship?.name ?? session.customer_details?.name ?? "",
    p_ship_address: address + phone,
  });
  if (error) { console.error("webhook: record_order", error.message); return json({ error: "No se pudo guardar" }, 500); }

  if (status === "refund_pending") {
    // Otra persona lo compró antes: se devuelve el dinero completo (también la comisión).
    try {
      if (pi) await s.refunds.create({ payment_intent: pi, reverse_transfer: true, refund_application_fee: true }, { idempotencyKey: `refund-${session.id}` });
    } catch (e) {
      console.error("webhook: refund", (e as Error).message);
      return json({ error: "No se pudo reembolsar" }, 500);
    }
    await admin.from("orders").update({ status: "refunded" }).eq("stripe_session_id", session.id);
  }
}
