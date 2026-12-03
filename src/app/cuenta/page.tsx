"use client";
import Link from "next/link";
import { ArrowRight, Eye, Heart, Package, Inbox, Plus, Store, Wallet, Megaphone } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { getPlan } from "@/lib/constants";
import { money, number, timeAgo } from "@/lib/format";
import { DailyBars, Meter } from "@/components/charts";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { ButtonLink, Card, EmptyState, StatTile, PageLoader } from "@/components/ui";

export default function AccountHome() {
  const { user } = useAuth();
  const store = useAsync(() => api.getMyStore());
  const stats = useAsync(() => api.getSellerStats(14));
  const reqs = useAsync(() => api.listIncomingRequests());
  const camps = useAsync(() => api.listMyCampaigns());
  if (!user) return null;
  const plan = getPlan(user.plan);
  const first = user.full_name.split(" ")[0] || "de nuevo";

  return (
    <div>
      <PageTitle
        title={`Hola, ${first}`}
        subtitle="Este es el resumen de tu actividad."
        action={store.data ? <ButtonLink href="/cuenta/productos/nuevo" variant="dark"><Plus className="h-4 w-4" /> Publicar producto</ButtonLink> : null}
      />

      {store.loading ? <PageLoader /> : !store.data ? (
        <Card className="relative mb-6 overflow-hidden p-8">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lime-300/50 blur-2xl" />
          <Store className="h-8 w-8" />
          <h2 className="mt-4 text-xl font-semibold tracking-tight">Abre tu tienda en FLIPMARKET</h2>
          <p className="mt-1 max-w-md text-sm text-neutral-600">Crea tu perfil público para publicar productos, recibir solicitudes y ver estadísticas.</p>
          <ButtonLink href="/cuenta/tienda" className="mt-5">Crear mi tienda <ArrowRight className="h-4 w-4" /></ButtonLink>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile accent label="Visitas totales" value={number(stats.data?.totalViews ?? 0)} icon={<Eye className="h-4 w-4" />} />
            <StatTile label="Favoritos" value={number(stats.data?.totalFavorites ?? 0)} icon={<Heart className="h-4 w-4" />} />
            <StatTile label="Anuncios activos" value={`${stats.data?.activeListings ?? 0}/${plan.maxListings}`} icon={<Package className="h-4 w-4" />} sub={<Meter value={stats.data?.activeListings ?? 0} max={plan.maxListings} className="mt-2" />} />
            <StatTile label="Ingresos (ventas completadas)" value={money(stats.data?.revenue ?? 0)} icon={<Wallet className="h-4 w-4" />} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Card className="p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-semibold">Visitas · últimos 14 días</h2>
                <Link href="/cuenta/estadisticas" className="text-sm text-neutral-500 hover:text-ink">Ver más</Link>
              </div>
              {stats.data && <DailyBars data={stats.data.viewsByDay} />}
            </Card>
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-semibold"><Inbox className="h-4 w-4" /> Solicitudes recientes</h2>
                <Link href="/cuenta/ventas" className="text-sm text-neutral-500 hover:text-ink">Todas</Link>
              </div>
              {(reqs.data ?? []).length === 0 ? <p className="text-sm text-neutral-500">Aún no has recibido solicitudes.</p> : (
                <ul className="space-y-3">
                  {reqs.data!.slice(0, 4).map((r) => (
                    <li key={r.id} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{r.product?.title}</p>
                        <p className="text-xs text-neutral-500">{r.kind === "purchase" ? `Oferta ${money(r.offer_price)}` : "Consulta"} · {r.buyer_name} · {timeAgo(r.created_at)}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <p className="text-sm text-neutral-500">Tu plan</p>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-2xl font-semibold tracking-tight">{plan.name}</p>
            <ButtonLink href="/cuenta/suscripcion" size="sm" variant="outline">Gestionar</ButtonLink>
          </div>
          {user.cancel_at_period_end && <p className="mt-2 text-xs text-amber-700">Se cancelará al final del periodo actual.</p>}
          <ul className="mt-4 space-y-1 text-sm text-neutral-600">{plan.features.slice(0, 3).map((f) => <li key={f}>· {f}</li>)}</ul>
        </Card>
        <Card className="p-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-2 font-semibold"><Megaphone className="h-4 w-4" /> Promociones activas</p>
            <Link href="/cuenta/promociones/nueva" className="text-sm text-neutral-500 hover:text-ink">Nueva</Link>
          </div>
          {(camps.data ?? []).filter((c) => c.status === "active").length === 0 ? (
            <EmptyState title="Sin campañas activas" text="Promociona un producto para conseguir más visitas." />
          ) : (
            <ul className="space-y-3">
              {camps.data!.filter((c) => c.status === "active").map((c) => (
                <li key={c.id} className="flex items-center justify-between text-sm">
                  <span className="truncate">{c.product?.title}</span>
                  <span className="font-mono text-xs text-neutral-500">{number(c.impressions)} imp · {number(c.clicks)} clics</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
