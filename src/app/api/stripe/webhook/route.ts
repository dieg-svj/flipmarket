import type Stripe from "stripe";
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
