"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, Heart, Pencil, Plus, Trash2, Pause, Play, Package, Megaphone, Lock } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { getPlan } from "@/lib/constants";
import { money } from "@/lib/format";
import { ProductImage } from "@/components/ProductArt";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { Meter } from "@/components/charts";
import { ButtonLink, Card, EmptyState, PageLoader, cn, useToast } from "@/components/ui";

const TABS = [["", "Todos"], ["active", "Activos"], ["paused", "Pausados"], ["sold", "Vendidos"], ["pending_review", "En revisión"]] as const;

export default function MyProducts() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("");
  const store = useAsync(() => api.getMyStore());
  const list = useAsync(async () => (user ? api.listProducts({ ownerId: user.id, includeInactive: true }) : []), [user?.id]);
  const privs = useAsync(async () => Object.fromEntries(await Promise.all((list.data ?? []).map(async (p) => [p.id, await api.getProductPrivate(p.id)]))), [list.data?.length]);
  if (!user) return null;
  const plan = getPlan(user.plan);
  const items = (list.data ?? []).filter((p) => !tab || p.status === tab);
  const active = (list.data ?? []).filter((p) => p.status === "active" || p.status === "pending_review").length;
  const isBusiness = user.plan === "business";
  const inventoryValue = (list.data ?? []).filter((p) => p.status === "active").reduce((a, p) => a + p.price * p.stock, 0);
  const inventoryCost = (list.data ?? []).filter((p) => p.status === "active").reduce((a, p) => a + (privs.data?.[p.id]?.purchase_cost ?? 0) * p.stock, 0);

  async function act(fn: () => Promise<unknown>, ok: string) {
    try { await fn(); toast(ok); list.reload(); } catch (e) { toast((e as Error).message, "error"); }
  }

  if (store.loading) return <PageLoader />;
  if (!store.data) return <EmptyState icon={<Package className="h-5 w-5" />} title="Primero crea tu tienda" text="Necesitas una tienda para publicar productos." action={<ButtonLink href="/cuenta/tienda" variant="dark">Crear tienda</ButtonLink>} />;

  return (
    <div>
      <PageTitle title="Mis productos" subtitle="Gestiona tus anuncios e inventario." action={<ButtonLink href="/cuenta/productos/nuevo" variant="dark"><Plus className="h-4 w-4" /> Nuevo producto</ButtonLink>} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-neutral-500">Anuncios activos</p>
          <p className="mt-1 font-mono text-2xl font-semibold">{active} <span className="text-base text-neutral-400">/ {plan.maxListings}</span></p>
          <Meter value={active} max={plan.maxListings} className="mt-3" />
          {active >= plan.maxListings && <Link href="/cuenta/suscripcion" className="mt-2 block text-xs font-medium underline">Ampliar límite</Link>}
        </Card>
        <Card className="relative p-5">
          <p className="text-sm text-neutral-500">Valor del inventario activo</p>
          <p className={cn("mt-1 font-mono text-2xl font-semibold", !isBusiness && "blur-sm")}>{money(inventoryValue)}</p>
          {!isBusiness && <Lock className="absolute right-5 top-5 h-4 w-4 text-neutral-400" />}
          <p className="mt-1 text-xs text-neutral-500">{isBusiness ? `Coste registrado: ${money(inventoryCost)}` : "Disponible en Business"}</p>
        </Card>
        <Card className="relative p-5">
          <p className="text-sm text-neutral-500">Beneficio previsto del stock</p>
          <p className={cn("mt-1 font-mono text-2xl font-semibold", !isBusiness && "blur-sm")}>{money(inventoryValue - inventoryCost)}</p>
          {!isBusiness && <Lock className="absolute right-5 top-5 h-4 w-4 text-neutral-400" />}
          <p className="mt-1 text-xs text-neutral-500">{isBusiness ? "Precio × stock − coste registrado" : "Disponible en Business"}</p>
        </Card>
      </div>

      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm", tab === k ? "bg-ink text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200")}>
            {l} <span className="ml-1 font-mono text-xs opacity-60">{(list.data ?? []).filter((p) => !k || p.status === k).length}</span>
          </button>
        ))}
      </div>

      {list.loading ? <PageLoader /> : items.length === 0 ? (
        <EmptyState icon={<Package className="h-5 w-5" />} title="No hay productos aquí" action={<ButtonLink href="/cuenta/productos/nuevo">Publicar producto</ButtonLink>} />
      ) : (
        <Card className="divide-y divide-neutral-100 overflow-hidden">
          {items.map((p) => {
            const cost = privs.data?.[p.id]?.purchase_cost;
            return (
              <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <Link href={`/producto/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl"><ProductImage src={p.images[0]} id={p.id} category={p.category} alt="" iconSize={26} /></div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                      <StatusBadge status={p.status} />
                      <span className="font-mono text-sm text-ink">{money(p.price)}</span>
                      {cost != null && <span>coste {money(cost)} · <b className={cn("font-mono", p.price - cost >= 0 ? "text-lime-700" : "text-red-600")}>{p.price - cost >= 0 ? "+" : ""}{money(p.price - cost)}</b></span>}
                      <span>stock {p.stock}</span>
                      <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{p.views_count}</span>
                      <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{p.favorites_count}</span>
                    </div>
                  </div>
                </Link>
                <div className="flex shrink-0 gap-1">
                  {p.status === "active" && <IconBtn title="Promocionar" href={`/cuenta/promociones/nueva?producto=${p.id}`}><Megaphone className="h-4 w-4" /></IconBtn>}
                  {p.status === "active" && <IconBtn title="Pausar" onClick={() => act(() => api.updateProduct(p.id, { status: "paused" }), "Anuncio pausado")}><Pause className="h-4 w-4" /></IconBtn>}
                  {p.status === "paused" && <IconBtn title="Activar" onClick={() => act(() => api.updateProduct(p.id, { status: "active" }), "Anuncio activado")}><Play className="h-4 w-4" /></IconBtn>}
                  {p.status !== "removed" && <IconBtn title="Editar" href={`/cuenta/productos/${p.id}`}><Pencil className="h-4 w-4" /></IconBtn>}
                  <IconBtn title="Eliminar" danger onClick={() => confirm("¿Eliminar este anuncio definitivamente?") && act(() => api.deleteProduct(p.id), "Anuncio eliminado")}><Trash2 className="h-4 w-4" /></IconBtn>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

function IconBtn({ title, onClick, href, danger, children }: { title: string; onClick?: () => void; href?: string; danger?: boolean; children: React.ReactNode }) {
  const cls = cn("grid h-9 w-9 place-items-center rounded-full border border-neutral-200 transition", danger ? "hover:border-red-300 hover:bg-red-50 hover:text-red-600" : "hover:border-ink");
  return href ? <Link href={href} title={title} aria-label={title} className={cls}>{children}</Link> : <button type="button" title={title} aria-label={title} onClick={onClick} className={cls}>{children}</button>;
}
