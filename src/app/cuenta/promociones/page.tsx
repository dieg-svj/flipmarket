"use client";
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Megaphone, Plus } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { AD_PRODUCTS } from "@/lib/constants";
import { cents, date, number, pct } from "@/lib/format";
import { isDemoMode } from "@/lib/config";
import { payCampaign } from "@/lib/billing";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { Button, ButtonLink, Card, EmptyState, Notice, PageLoader, StatTile, useToast } from "@/components/ui";

export default function PromotionsPage() {
  return <Suspense fallback={<PageLoader />}><Promotions /></Suspense>;
}

function Promotions() {
  const toast = useToast();
  const sp = useSearchParams();
  const list = useAsync(() => api.listMyCampaigns());
  useEffect(() => {
    if (sp.get("ok")) toast("Pago recibido. La campaña se activará en cuanto Stripe lo confirme.");
    if (sp.get("cancelado")) toast("Pago cancelado", "error");
  }, [sp, toast]);

  const c = list.data ?? [];
  const tot = c.reduce((a, x) => ({ imp: a.imp + x.impressions, clk: a.clk + x.clicks, vis: a.vis + x.product_visits, cost: a.cost + (x.status === "pending_payment" || x.status === "cancelled" && !x.starts_at ? 0 : x.cost_cents) }), { imp: 0, clk: 0, vis: 0, cost: 0 });

  async function pay(id: string) {
    const r = await payCampaign(id);
    if (r.kind === "redirect") location.href = r.url;
    else if (r.kind === "demo") { await api.activateCampaignDemo(id); toast("Campaña activada (demo, sin cobro)"); list.reload(); }
    else toast(r.message, "error");
  }

  return (
    <div>
      <PageTitle title="Mis promociones" subtitle="Campañas FLIP ADS y sus resultados." action={<ButtonLink href="/cuenta/promociones/nueva" variant="dark"><Plus className="h-4 w-4" /> Nueva campaña</ButtonLink>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile accent label="Impresiones" value={number(tot.imp)} />
        <StatTile label="Clics" value={number(tot.clk)} sub={`CTR ${pct(tot.imp ? (tot.clk / tot.imp) * 100 : null)}`} />
        <StatTile label="Visitas al producto" value={number(tot.vis)} />
        <StatTile label="Coste total" value={cents(tot.cost)} sub={tot.clk ? `${cents(tot.cost / tot.clk)} por clic` : undefined} />
      </div>
      {isDemoMode && <Notice tone="pending" className="mb-6" title="Stripe pendiente de configuración">En modo demo las campañas se activan sin cobro y quedan marcadas como «demo». Las métricas sí son reales: se registran al ver y pulsar tus anuncios en este navegador.</Notice>}
      {list.loading ? <PageLoader /> : c.length === 0 ? (
        <EmptyState icon={<Megaphone className="h-5 w-5" />} title="Aún no has creado campañas" text="Destaca tus productos en portada o en su categoría." action={<ButtonLink href="/cuenta/promociones/nueva">Crear campaña</ButtonLink>} />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-5 py-3 font-medium">Producto / tipo</th><th className="px-3 py-3 font-medium">Estado</th><th className="px-3 py-3 font-medium">Periodo</th>
                <th className="px-3 py-3 text-right font-medium">Impr.</th><th className="px-3 py-3 text-right font-medium">Clics</th><th className="px-3 py-3 text-right font-medium">Visitas</th><th className="px-3 py-3 text-right font-medium">Coste</th><th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {c.map((x) => (
                <tr key={x.id} className="border-t border-neutral-100">
                  <td className="px-5 py-3">
                    <Link href={`/producto/${x.product_id}`} className="block max-w-[220px] truncate font-medium hover:underline">{x.product?.title ?? "—"}</Link>
                    <span className="text-xs text-neutral-500">{AD_PRODUCTS.find((a) => a.id === x.type)?.name} · {x.days} días</span>
                  </td>
                  <td className="px-3 py-3"><StatusBadge status={x.status} />{x.paid_demo && <span className="ml-1 text-[10px] text-neutral-400">demo</span>}</td>
                  <td className="px-3 py-3 text-xs text-neutral-500">{x.starts_at ? `${date(x.starts_at)} → ${date(x.ends_at)}` : "—"}</td>
                  <td className="px-3 py-3 text-right font-mono">{number(x.impressions)}</td>
                  <td className="px-3 py-3 text-right font-mono">{number(x.clicks)}</td>
                  <td className="px-3 py-3 text-right font-mono">{number(x.product_visits)}</td>
                  <td className="px-3 py-3 text-right font-mono">{cents(x.cost_cents)}</td>
                  <td className="px-5 py-3 text-right">
                    {x.status === "pending_payment" && (
                      <div className="flex justify-end gap-1">
                        <Button size="sm" onClick={() => pay(x.id)}>Pagar</Button>
                        <Button size="sm" variant="ghost" onClick={async () => { await api.cancelCampaign(x.id); list.reload(); }}>Cancelar</Button>
                      </div>
                    )}
                    {x.status === "active" && <Button size="sm" variant="ghost" onClick={async () => { if (confirm("¿Detener la campaña? No se reembolsa el importe.")) { await api.cancelCampaign(x.id); list.reload(); } }}>Detener</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
