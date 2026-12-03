"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BadgeCheck, Search } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { AD_PRODUCTS, categoryLabel, getPlan } from "@/lib/constants";
import { cents, date, money, number } from "@/lib/format";
import type { CampaignStatus, ProductStatus, ReportStatus, Role } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { ProductImage } from "@/components/ProductArt";
import { Button, Card, EmptyState, Input, PageLoader, Select, useToast } from "@/components/ui";

const TITLES: Record<string, [string, string]> = {
  usuarios: ["Usuarios", "Roles, suspensiones y planes."],
  moderacion: ["Moderación", "Productos pendientes de revisión."],
  productos: ["Productos publicados", "Todos los anuncios de la plataforma."],
  vendedores: ["Vendedores", "Tiendas y verificación."],
  anuncios: ["Anuncios promocionados", "Campañas FLIP ADS."],
  suscripciones: ["Suscripciones", "Usuarios con plan de pago."],
  pagos: ["Pagos", "Registro de cobros (escritos por el webhook de Stripe)."],
  reportes: ["Reportes", "Denuncias de usuarios sobre anuncios."],
};

export default function AdminSection() {
  const { section } = useParams<{ section: string }>();
  const t = TITLES[section];
  if (!t) return <EmptyState title="Sección no encontrada" />;
  return (
    <div>
      <PageTitle title={t[0]} subtitle={t[1]} />
      {section === "usuarios" && <UsersAdmin />}
      {section === "suscripciones" && <UsersAdmin onlyPaid />}
      {section === "moderacion" && <ProductsAdmin initial="pending_review" />}
      {section === "productos" && <ProductsAdmin initial="" />}
      {section === "vendedores" && <StoresAdmin />}
      {section === "anuncios" && <CampaignsAdmin />}
      {section === "pagos" && <PaymentsAdmin />}
      {section === "reportes" && <ReportsAdmin />}
    </div>
  );
}

function useAct(reload: () => void) {
  const toast = useToast();
  return async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast(ok); reload(); } catch (e) { toast((e as Error).message, "error"); }
  };
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500"><tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </Card>
  );
}
const Td = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <td className={`border-t border-neutral-100 px-4 py-3 ${className}`}>{children}</td>;

function UsersAdmin({ onlyPaid }: { onlyPaid?: boolean }) {
  const { user: me } = useAuth();
  const [q, setQ] = useState("");
  const list = useAsync(() => api.admin.listUsers());
  const act = useAct(list.reload);
  if (list.loading) return <PageLoader />;
  const rows = (list.data ?? []).filter((u) => (!onlyPaid || u.plan !== "free") && (u.email + u.full_name).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="relative mb-4 max-w-sm"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" /><Input className="pl-10" placeholder="Buscar por nombre o email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Table head={onlyPaid ? ["Usuario", "Plan", "Estado", "Renovación", "Cancelación"] : ["Usuario", "Rol", "Plan", "Alta", "Estado", ""]}>
        {rows.map((u) => (
          <tr key={u.id}>
            <Td><p className="font-medium">{u.full_name || "—"}</p><p className="text-xs text-neutral-500">{u.email}</p></Td>
            {onlyPaid ? (
              <>
                <Td>{getPlan(u.plan).name}</Td>
                <Td>{u.plan_status}</Td>
                <Td>{date(u.current_period_end)}</Td>
                <Td>{u.cancel_at_period_end ? "Programada" : "—"}</Td>
              </>
            ) : (
              <>
                <Td>
                  <Select value={u.role} disabled={u.id === me?.id} onChange={(e) => act(() => api.admin.setUserRole(u.id, e.target.value as Role), "Rol actualizado")} className="h-9 w-36 py-1.5 text-xs">
                    <option value="buyer">Comprador</option><option value="seller">Vendedor</option><option value="admin">Administrador</option>
                  </Select>
                </Td>
                <Td>{getPlan(u.plan).name}</Td>
                <Td className="text-neutral-500">{date(u.created_at)}</Td>
                <Td>{u.suspended ? <span className="text-xs font-medium text-red-600">Suspendido</span> : <span className="text-xs text-neutral-500">Activo</span>}</Td>
                <Td className="text-right">{u.id !== me?.id && <Button size="sm" variant={u.suspended ? "outline" : "ghost"} onClick={() => act(() => api.admin.setUserSuspended(u.id, !u.suspended), u.suspended ? "Usuario reactivado" : "Usuario suspendido")}>{u.suspended ? "Reactivar" : "Suspender"}</Button>}</Td>
              </>
            )}
          </tr>
        ))}
      </Table>
    </>
  );
}

function ProductsAdmin({ initial }: { initial: ProductStatus | "" }) {
  const [status, setStatus] = useState<ProductStatus | "">(initial);
  const list = useAsync(() => api.admin.listProducts(status), [status]);
  const act = useAct(list.reload);
  return (
    <>
      <Select value={status} onChange={(e) => setStatus(e.target.value as ProductStatus | "")} className="mb-4 max-w-xs">
        <option value="">Todos los estados</option><option value="pending_review">En revisión</option><option value="active">Activos</option><option value="paused">Pausados</option><option value="sold">Vendidos</option><option value="removed">Retirados</option>
      </Select>
      {list.loading ? <PageLoader /> : (list.data ?? []).length === 0 ? <EmptyState title="No hay productos en este estado" /> : (
        <Table head={["Producto", "Tienda", "Precio", "Estado", "Acciones"]}>
          {list.data!.map((p) => (
            <tr key={p.id}>
              <Td><Link href={`/producto/${p.id}`} className="flex items-center gap-3"><span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl"><ProductImage src={p.images[0]} id={p.id} category={p.category} alt="" iconSize={16} /></span><span className="max-w-[220px] truncate font-medium hover:underline">{p.title}</span></Link><span className="text-xs text-neutral-500">{categoryLabel(p.category)}</span></Td>
              <Td className="text-neutral-600">{p.store?.name}</Td>
              <Td className="font-mono">{money(p.price)}</Td>
              <Td><StatusBadge status={p.status} /></Td>
              <Td>
                <div className="flex gap-1">
                  {p.status !== "active" && p.status !== "sold" && <Button size="sm" onClick={() => act(() => api.admin.setProductStatus(p.id, "active"), "Producto aprobado")}>Aprobar</Button>}
                  {p.status !== "removed" && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => act(() => api.admin.setProductStatus(p.id, "removed"), "Producto retirado")}>Retirar</Button>}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function StoresAdmin() {
  const list = useAsync(() => api.admin.listStores());
  const act = useAct(list.reload);
  if (list.loading) return <PageLoader />;
  return (
    <Table head={["Tienda", "Propietario", "Productos", "Alta", "Verificación"]}>
      {list.data!.map((s) => (
        <tr key={s.id}>
          <Td><Link href={`/tienda/${s.slug}`} className="flex items-center gap-1 font-medium hover:underline">{s.name}{s.verified && <BadgeCheck className="h-4 w-4 text-lime-600" />}</Link><span className="text-xs text-neutral-500">/{s.slug}</span></Td>
          <Td className="text-neutral-600">{s.owner_email}</Td>
          <Td className="font-mono">{s.product_count}</Td>
          <Td className="text-neutral-500">{date(s.created_at)}</Td>
          <Td><Button size="sm" variant={s.verified ? "ghost" : "outline"} onClick={() => act(() => api.admin.setStoreVerified(s.id, !s.verified), s.verified ? "Verificación retirada" : "Tienda verificada")}>{s.verified ? "Quitar verificación" : "Verificar"}</Button></Td>
        </tr>
      ))}
    </Table>
  );
}

function CampaignsAdmin() {
  const list = useAsync(() => api.admin.listCampaigns());
  const act = useAct(list.reload);
  if (list.loading) return <PageLoader />;
  if (!list.data!.length) return <EmptyState title="Sin campañas" />;
  return (
    <Table head={["Producto / formato", "Estado", "Impr.", "Clics", "Visitas", "Coste", ""]}>
      {list.data!.map((c) => (
        <tr key={c.id}>
          <Td><p className="max-w-[220px] truncate font-medium">{c.product?.title ?? "—"}</p><p className="text-xs text-neutral-500">{AD_PRODUCTS.find((a) => a.id === c.type)?.name} · {c.days} d · {date(c.created_at)}</p></Td>
          <Td><StatusBadge status={c.status} />{c.paid_demo && <span className="ml-1 text-[10px] text-neutral-400">demo</span>}</Td>
          <Td className="font-mono">{number(c.impressions)}</Td>
          <Td className="font-mono">{number(c.clicks)}</Td>
          <Td className="font-mono">{number(c.product_visits)}</Td>
          <Td className="font-mono">{cents(c.cost_cents)}</Td>
          <Td>
            {c.status === "active" && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => act(() => api.admin.setCampaignStatus(c.id, "rejected" as CampaignStatus), "Campaña rechazada")}>Rechazar</Button>}
          </Td>
        </tr>
      ))}
    </Table>
  );
}

function PaymentsAdmin() {
  const list = useAsync(() => api.admin.listPayments());
  if (list.loading) return <PageLoader />;
  if (!list.data!.length) return <EmptyState title="Sin pagos registrados" text="Los pagos aparecen cuando el webhook de Stripe los confirma." />;
  return (
    <Table head={["Descripción", "Tipo", "Fecha", "Estado", "Importe"]}>
      {list.data!.map((p) => (
        <tr key={p.id}>
          <Td>{p.description}</Td>
          <Td>{p.kind === "subscription" ? "Suscripción" : "FLIP ADS"}</Td>
          <Td className="text-neutral-500">{date(p.created_at)}</Td>
          <Td><StatusBadge status={p.status} /></Td>
          <Td className="text-right font-mono">{cents(p.amount_cents)}</Td>
        </tr>
      ))}
    </Table>
  );
}

function ReportsAdmin() {
  const list = useAsync(() => api.admin.listReports());
  const act = useAct(list.reload);
  if (list.loading) return <PageLoader />;
  if (!list.data!.length) return <EmptyState title="Sin reportes" />;
  return (
    <Table head={["Anuncio", "Motivo", "Fecha", "Estado", "Acciones"]}>
      {list.data!.map((r) => (
        <tr key={r.id}>
          <Td>{r.product ? <Link href={`/producto/${r.product.id}`} className="font-medium hover:underline">{r.product.title}</Link> : "—"}</Td>
          <Td><p>{r.reason}</p>{r.details && <p className="text-xs text-neutral-500">{r.details}</p>}</Td>
          <Td className="text-neutral-500">{date(r.created_at)}</Td>
          <Td><StatusBadge status={r.status} /></Td>
          <Td>
            {r.status === "open" && (
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="danger" onClick={() => act(async () => { await api.admin.setProductStatus(r.product_id, "removed"); await api.admin.setReportStatus(r.id, "resolved" as ReportStatus); }, "Anuncio retirado y reporte resuelto")}>Retirar anuncio</Button>
                <Button size="sm" variant="ghost" onClick={() => act(() => api.admin.setReportStatus(r.id, "dismissed"), "Reporte descartado")}>Descartar</Button>
              </div>
            )}
          </Td>
        </tr>
      ))}
    </Table>
  );
}
