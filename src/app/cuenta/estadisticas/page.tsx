"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, Heart, Package, Inbox, Lock } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { number } from "@/lib/format";
import { DailyBars } from "@/components/charts";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { Card, PageLoader, StatTile, cn } from "@/components/ui";

export default function StatsPage() {
  const { user } = useAuth();
  const advanced = user?.plan !== "free";
  const [days, setDays] = useState(7);
  const stats = useAsync(() => api.getSellerStats(days), [days]);
  const s = stats.data;
  const periodViews = s?.viewsByDay.reduce((a, d) => a + d.value, 0) ?? 0;

  return (
    <div>
      <PageTitle
        title="Estadísticas"
        subtitle="Rendimiento real de tus publicaciones."
        action={
          <div className="flex rounded-full bg-neutral-100 p-1">
            {[7, 30, 90].map((d) => {
              const locked = d > 7 && !advanced;
              return (
                <button key={d} disabled={locked} onClick={() => setDays(d)} title={locked ? "Disponible en Pro" : undefined} className={cn("flex items-center gap-1 rounded-full px-4 py-1.5 text-sm", days === d ? "bg-white shadow-card" : "text-neutral-600", locked && "opacity-50")}>
                  {locked && <Lock className="h-3 w-3" />}{d} días
                </button>
              );
            })}
          </div>
        }
      />
      {!advanced && <p className="mb-4 text-sm text-neutral-500">Con <Link href="/cuenta/suscripcion" className="font-medium text-ink underline">Pro</Link> desbloqueas 30 y 90 días y el ranking completo.</p>}
      {stats.loading || !s ? <PageLoader /> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile accent label={`Visitas (${days} d)`} value={number(periodViews)} icon={<Eye className="h-4 w-4" />} sub={`${number(s.totalViews)} en total`} />
            <StatTile label="Favoritos" value={number(s.totalFavorites)} icon={<Heart className="h-4 w-4" />} />
            <StatTile label="Activos / vendidos" value={`${s.activeListings} / ${s.soldListings}`} icon={<Package className="h-4 w-4" />} />
            <StatTile label="Solicitudes abiertas" value={s.openRequests} icon={<Inbox className="h-4 w-4" />} />
          </div>
          <Card className="mt-6 p-6">
            <h2 className="mb-5 font-semibold">Visitas diarias</h2>
            <DailyBars data={s.viewsByDay} height={220} />
          </Card>
          <Card className="mt-6 overflow-hidden">
            <div className="flex items-center justify-between p-6 pb-3"><h2 className="font-semibold">Productos más vistos</h2></div>
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500">
                <tr><th className="px-6 py-2 font-medium">Producto</th><th className="px-3 py-2 font-medium">Estado</th><th className="px-3 py-2 text-right font-medium">Visitas</th><th className="px-6 py-2 text-right font-medium">Favoritos</th></tr>
              </thead>
              <tbody>
                {s.topProducts.slice(0, advanced ? 5 : 3).map((p) => (
                  <tr key={p.id} className="border-t border-neutral-100">
                    <td className="max-w-[260px] truncate px-6 py-3"><Link href={`/producto/${p.id}`} className="hover:underline">{p.title}</Link></td>
                    <td className="px-3 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-3 py-3 text-right font-mono">{number(p.views_count)}</td>
                    <td className="px-6 py-3 text-right font-mono">{number(p.favorites_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
