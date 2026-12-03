"use client";
import Link from "next/link";
import { Users, Store, Package, Megaphone, Flag, Wallet } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { cents, number } from "@/lib/format";
import { PLANS } from "@/lib/constants";
import { isDemoMode } from "@/lib/config";
import { PageTitle } from "@/components/DashboardShell";
import { Card, Notice, PageLoader, StatTile } from "@/components/ui";
import { Meter } from "@/components/charts";

export default function AdminHome() {
  const s = useAsync(() => api.admin.stats());
  if (s.loading || !s.data) return <PageLoader />;
  const d = s.data;
  return (
    <div>
      <PageTitle title="Estadísticas generales" subtitle="Visión global de la plataforma." />
      {isDemoMode && <Notice className="mb-6" tone="warn">Modo demo: estas cifras se calculan sobre los datos de ejemplo guardados en este navegador.</Notice>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile accent label="Usuarios" value={number(d.users)} icon={<Users className="h-4 w-4" />} />
        <StatTile label="Tiendas" value={number(d.sellers)} icon={<Store className="h-4 w-4" />} />
        <StatTile label="Productos activos" value={`${number(d.activeProducts)} / ${number(d.products)}`} icon={<Package className="h-4 w-4" />} />
        <StatTile label="Campañas activas" value={number(d.activeCampaigns)} icon={<Megaphone className="h-4 w-4" />} />
        <Link href="/admin/reportes"><StatTile label="Reportes abiertos" value={number(d.openReports)} icon={<Flag className="h-4 w-4" />} sub={d.openReports ? "Requieren revisión" : "Todo al día"} /></Link>
        <StatTile label="Ingresos cobrados (Stripe)" value={cents(d.revenueCents)} icon={<Wallet className="h-4 w-4" />} sub={isDemoMode ? "Sin cobros reales en demo" : undefined} />
      </div>
      <Card className="mt-6 p-6">
        <h2 className="mb-4 font-semibold">Distribución de planes</h2>
        <div className="space-y-4">
          {PLANS.map((p) => (
            <div key={p.id}>
              <div className="mb-1 flex justify-between text-sm"><span>{p.name}</span><span className="font-mono">{d.plans[p.id]} · {d.users ? Math.round((d.plans[p.id] / d.users) * 100) : 0} %</span></div>
              <Meter value={d.plans[p.id]} max={d.users} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
