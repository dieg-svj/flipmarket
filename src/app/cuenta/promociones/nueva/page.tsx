"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { AD_DURATIONS, AD_PRODUCTS, campaignCostCents, getPlan } from "@/lib/constants";
import { cents, money } from "@/lib/format";
import { isDemoMode } from "@/lib/config";
import { payCampaign } from "@/lib/billing";
import type { CampaignType } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { PageTitle } from "@/components/DashboardShell";
import { ProductImage } from "@/components/ProductArt";
import { AdLabel, Button, ButtonLink, Card, EmptyState, Notice, PageLoader, cn, useToast } from "@/components/ui";

export default function NewCampaignPage() {
  return <Suspense fallback={<PageLoader />}><NewCampaign /></Suspense>;
}

function NewCampaign() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const products = useAsync(async () => (user ? api.listProducts({ ownerId: user.id }) : []), [user?.id]);
  const [pid, setPid] = useState(sp.get("producto") ?? "");
  const [type, setType] = useState<CampaignType>("home_featured");
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const plan = getPlan(user.plan);
  const cost = campaignCostCents(type, days, user.plan);
  const base = AD_PRODUCTS.find((a) => a.id === type)!.pricePerDayCents * days;
  const selected = products.data?.find((p) => p.id === pid);

  async function submit() {
    if (!pid) return toast("Elige un producto", "error");
    setBusy(true);
    try {
      const c = await api.createCampaign({ product_id: pid, type, days });
      const r = await payCampaign(c.id);
      if (r.kind === "redirect") { location.href = r.url; return; }
      if (r.kind === "demo") { await api.activateCampaignDemo(c.id); toast("Campaña activada (demo, sin cobro)"); }
      else toast(r.message, "error");
      router.push("/cuenta/promociones");
    } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(false); }
  }

  if (products.loading) return <PageLoader />;
  if (!products.data!.length) return <EmptyState title="No tienes productos activos" text="Publica un producto para poder promocionarlo." action={<ButtonLink href="/cuenta/productos/nuevo">Publicar producto</ButtonLink>} />;

  return (
    <div>
      <PageTitle title="Nueva campaña FLIP ADS" subtitle="Elige producto, formato y duración." />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">1. Producto</h2>
            <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {products.data!.map((p) => (
                <button key={p.id} onClick={() => setPid(p.id)} className={cn("flex items-center gap-3 rounded-2xl border p-2.5 text-left transition", pid === p.id ? "border-ink ring-2 ring-lime-400" : "border-neutral-200 hover:border-neutral-400")}>
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl"><ProductImage src={p.images[0]} id={p.id} category={p.category} alt="" iconSize={20} /></div>
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{p.title}</p><p className="font-mono text-xs text-neutral-500">{money(p.price)}</p></div>
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">2. Formato</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {AD_PRODUCTS.map((a) => (
                <button key={a.id} onClick={() => setType(a.id)} className={cn("relative rounded-2xl border p-4 text-left transition", type === a.id ? "border-ink bg-ink text-white" : "border-neutral-200 hover:border-neutral-400")}>
                  <Icon name={a.icon} className={cn("h-5 w-5", type === a.id && "text-lime-400")} />
                  <p className="mt-3 font-medium">{a.name}</p>
                  <p className={cn("mt-1 text-xs", type === a.id ? "text-neutral-400" : "text-neutral-500")}>{a.description}</p>
                  <p className="mt-2 font-mono text-sm">{cents(a.pricePerDayCents)}/día</p>
                  {type === a.id && <Check className="absolute right-4 top-4 h-4 w-4 text-lime-400" />}
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">3. Duración</h2>
            <div className="flex flex-wrap gap-2">
              {AD_DURATIONS.map((d) => <button key={d} onClick={() => setDays(d)} className={cn("rounded-full border px-5 py-2.5 text-sm font-medium", days === d ? "border-ink bg-ink text-white" : "border-neutral-200")}>{d} días</button>)}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="sticky top-24 p-6">
            <h2 className="font-semibold">Resumen</h2>
            {selected && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200">
                <div className="relative aspect-[16/9]"><ProductImage src={selected.images[0]} id={selected.id} category={selected.category} alt="" /><AdLabel className="absolute left-3 top-3" /></div>
                <p className="truncate p-3 text-sm font-medium">{selected.title}</p>
              </div>
            )}
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Precio base</dt><dd className="font-mono">{cents(base)}</dd></div>
              {plan.adDiscount > 0 && <div className="flex justify-between text-lime-700"><dt>Descuento plan {plan.name}</dt><dd className="font-mono">−{cents(base - cost)}</dd></div>}
              <div className="flex justify-between border-t border-neutral-100 pt-2 text-base font-semibold"><dt>Total</dt><dd className="font-mono">{cents(cost)}</dd></div>
            </dl>
            <Button className="mt-5 w-full" size="lg" variant="dark" onClick={submit} loading={busy} disabled={!pid}>{isDemoMode ? "Activar campaña (demo)" : "Pagar con Stripe"}</Button>
            <p className="mt-3 text-xs text-neutral-500">Tu producto mostrará la etiqueta «Publicidad». La campaña empieza cuando se confirma el pago.</p>
            {isDemoMode && <Notice tone="pending" className="mt-4">Stripe pendiente de configuración: en modo demo no se cobra nada.</Notice>}
          </Card>
        </div>
      </div>
    </div>
  );
}
