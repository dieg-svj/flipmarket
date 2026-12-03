"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CreditCard } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { PLANS, getPlan } from "@/lib/constants";
import { cents, date } from "@/lib/format";
import { isDemoMode } from "@/lib/config";
import { openBillingPortal, startSubscription } from "@/lib/billing";
import type { PlanId } from "@/lib/types";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { Button, Card, Notice, PageLoader, PendingConfig, cn, useToast } from "@/components/ui";

export default function SubscriptionPage() {
  return <Suspense fallback={<PageLoader />}><Subscription /></Suspense>;
}

function Subscription() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const sp = useSearchParams();
  const payments = useAsync(() => api.listMyPayments());
  const [busy, setBusy] = useState<string | null>(null);
  const [notConfigured, setNotConfigured] = useState(false);
  const wanted = sp.get("plan");

  useEffect(() => {
    if (sp.get("ok")) toast("¡Suscripción iniciada! Tu plan se actualizará en unos segundos.");
  }, [sp, toast]);

  if (!user) return null;
  const current = getPlan(user.plan);

  async function choose(plan: PlanId) {
    setBusy(plan);
    try {
      if (plan === "free") {
        if (isDemoMode) { await api.cancelPlanDemo(); await refresh(); toast("Tu plan se cancelará al final del periodo (demo)"); }
        else await portal();
        return;
      }
      const r = user!.plan !== "free" && !isDemoMode ? await openBillingPortal() : await startSubscription(plan);
      if (r.kind === "redirect") location.href = r.url;
      else if (r.kind === "demo") { await api.changePlanDemo(plan); await refresh(); payments.reload(); toast(`Plan ${getPlan(plan).name} activado (demo, sin cobro)`); }
      else if (r.kind === "not_configured") setNotConfigured(true);
      else toast(r.message, "error");
    } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(null); }
  }
  async function portal() {
    const r = await openBillingPortal();
    if (r.kind === "redirect") location.href = r.url;
    else if (r.kind === "not_configured") setNotConfigured(true);
    else if (r.kind === "error") toast(r.message, "error");
  }

  return (
    <div>
      <PageTitle title="Suscripción" subtitle="Cambia de plan o cancela cuando quieras." />
      {(isDemoMode || notConfigured) && (
        <div className="mb-6">
          <PendingConfig service="Stripe" envVars={["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_PRO", "STRIPE_PRICE_BUSINESS"]}>
            {isDemoMode ? "Modo demo: los cambios de plan se aplican sin cobro y quedan marcados como «demo»." : "No es posible cobrar ni cambiar de plan hasta que se configure Stripe en el servidor."}
          </PendingConfig>
        </div>
      )}
      <Card className="mb-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-neutral-500">Plan actual</p>
          <p className="text-2xl font-semibold tracking-tight">{current.name} {current.priceMonthly > 0 && <span className="font-mono text-base text-neutral-500">· {current.priceMonthly.toFixed(2).replace(".", ",")} €/mes</span>}</p>
          {user.current_period_end && <p className="mt-1 text-sm text-neutral-500">{user.cancel_at_period_end ? "Se cancela el" : "Se renueva el"} {date(user.current_period_end)}</p>}
        </div>
        {user.plan !== "free" && !isDemoMode && <Button variant="outline" onClick={portal}><CreditCard className="h-4 w-4" /> Gestionar pago y facturas</Button>}
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = p.id === user.plan;
          return (
            <Card key={p.id} className={cn("flex flex-col p-6", wanted === p.id && !isCurrent && "ring-2 ring-lime-400", isCurrent && "border-ink")}>
              <div className="flex items-center justify-between"><p className="text-lg font-semibold">{p.name}</p>{isCurrent && <span className="rounded-full bg-lime-400 px-2.5 py-0.5 text-xs font-semibold">Actual</span>}</div>
              <p className="mt-2 font-mono text-3xl font-semibold">{p.priceMonthly ? p.priceMonthly.toFixed(2).replace(".", ",") : "0"} €<span className="font-sans text-sm font-normal text-neutral-500">/mes</span></p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-lime-600" />{f}</li>)}</ul>
              <Button className="mt-6 w-full" variant={p.highlight ? "primary" : "dark"} disabled={isCurrent || (p.id === "free" && user.cancel_at_period_end)} loading={busy === p.id} onClick={() => p.id === "free" ? confirm("¿Cancelar tu suscripción? Mantendrás las ventajas hasta el final del periodo.") && choose("free") : choose(p.id)}>
                {isCurrent ? "Plan actual" : p.id === "free" ? (user.cancel_at_period_end ? "Cancelación programada" : "Cancelar suscripción") : `Cambiar a ${p.name}`}
              </Button>
            </Card>
          );
        })}
      </div>
      <Card className="mt-6 overflow-hidden">
        <h2 className="p-6 pb-3 font-semibold">Historial de pagos</h2>
        {(payments.data ?? []).length === 0 ? <p className="px-6 pb-6 text-sm text-neutral-500">Sin pagos todavía.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
            <tbody>
              {payments.data!.map((p) => (
                <tr key={p.id} className="border-t border-neutral-100">
                  <td className="px-6 py-3">{p.description}</td>
                  <td className="px-3 py-3 text-neutral-500">{date(p.created_at)}</td>
                  <td className="px-3 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-6 py-3 text-right font-mono">{cents(p.amount_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Card>
      {!isDemoMode && <Notice className="mt-6">Los pagos se procesan de forma segura con Stripe. FLIPMARKET no almacena datos de tarjetas.</Notice>}
    </div>
  );
}
