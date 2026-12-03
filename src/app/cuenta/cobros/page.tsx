"use client";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, CreditCard, ExternalLink, Landmark, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageTitle } from "@/components/DashboardShell";
import { Button, ButtonLink, Card, Notice, PageLoader, useToast } from "@/components/ui";
import { getPayoutStatus, openPayoutDashboard, startPayoutOnboarding, type PayoutStatus } from "@/lib/billing";
import { PLATFORM_FEE_PERCENT } from "@/lib/constants";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";

export default function PayoutsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const store = useAsync(() => api.getMyStore());
  const [status, setStatus] = useState<PayoutStatus | null>(null);
  const [err, setErr] = useState<{ error: string; notConfigured?: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await getPayoutStatus();
    if ("error" in r) { setErr(r); setStatus(null); } else { setStatus(r); setErr(null); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function go(fn: typeof startPayoutOnboarding) {
    setBusy(true);
    const r = await fn();
    if (r.kind === "redirect") { location.href = r.url; return; }
    toast(r.kind === "demo" ? "No disponible en modo demo." : r.message, "error");
    setBusy(false);
  }

  if (!user || loading || store.loading) return <PageLoader />;

  return (
    <div>
      <PageTitle title="Cobros" subtitle="Recibe en tu cuenta bancaria el dinero de las ventas pagadas con tarjeta." />

      {!store.data ? (
        <Notice title="Primero crea tu tienda">
          Para cobrar ventas necesitas una tienda. <ButtonLink href="/cuenta/tienda" size="sm" className="ml-2">Crear tienda</ButtonLink>
        </Notice>
      ) : err ? (
        <Notice tone={err.notConfigured ? "pending" : "warn"} title={err.notConfigured ? "Cobros · pendiente de configuración" : "No se pudo consultar el estado"}>{err.error}</Notice>
      ) : status?.ready ? (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400"><BadgeCheck className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">Cobros activados</h2>
              <p className="mt-1 text-sm text-neutral-600">Tus productos muestran el botón <b>Comprar ahora</b>. Cuando alguien paga, Stripe te transfiere el importe menos la comisión del {PLATFORM_FEE_PERCENT} % de FLIPMARKET.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="dark" loading={busy} onClick={() => go(openPayoutDashboard)}><ExternalLink className="h-4 w-4" />Ver saldo y transferencias</Button>
                <ButtonLink href="/cuenta/pedidos" variant="outline">Ver pedidos</ButtonLink>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-lime-400"><Landmark className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">{status?.connected ? "Termina de activar tus cobros" : "Activa los cobros con tarjeta"}</h2>
              <p className="mt-1 text-sm text-neutral-600">
                {status?.connected
                  ? status.details_submitted
                    ? "Stripe está revisando tus datos. Suele tardar unos minutos. Si te pide algo más, pulsa el botón."
                    : "Te faltan datos por completar en Stripe."
                  : "Stripe te pedirá tus datos personales y tu IBAN para enviarte el dinero de tus ventas. FLIPMARKET no ve ni guarda tus datos bancarios."}
              </p>
              {status?.connected && status.pending_requirements > 0 && <p className="mt-2 text-sm text-amber-700">Datos pendientes en Stripe: {status.pending_requirements}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="dark" loading={busy} onClick={() => go(startPayoutOnboarding)}>{status?.connected ? "Continuar en Stripe" : "Conectar con Stripe"}</Button>
                {status?.connected && <Button variant="outline" onClick={load}>Comprobar estado</Button>}
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { icon: CreditCard, t: "El comprador paga con tarjeta", d: "Directamente en FLIPMARKET, de forma segura con Stripe." },
          { icon: Landmark, t: `Recibes el ${100 - PLATFORM_FEE_PERCENT} %`, d: `FLIPMARKET se queda una comisión del ${PLATFORM_FEE_PERCENT} % por venta.` },
          { icon: ShieldCheck, t: "Tus datos, en Stripe", d: "Tus datos bancarios los gestiona Stripe, no FLIPMARKET." },
        ].map(({ icon: I, t, d }) => (
          <Card key={t} className="p-5">
            <I className="h-5 w-5 text-lime-600" />
            <p className="mt-3 font-medium">{t}</p>
            <p className="mt-1 text-sm text-neutral-500">{d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
