"use client";
import Link from "next/link";
import { useState } from "react";
import { Inbox, Check, X, PackageCheck } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { money, timeAgo } from "@/lib/format";
import type { TradeRequest } from "@/lib/types";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { ProductImage } from "@/components/ProductArt";
import { Button, Card, EmptyState, PageLoader, StatTile, cn, useToast } from "@/components/ui";

export default function SalesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"in" | "out">("in");
  const incoming = useAsync(() => api.listIncomingRequests());
  const outgoing = useAsync(() => api.listOutgoingRequests());
  const list = tab === "in" ? incoming : outgoing;
  const done = (incoming.data ?? []).filter((r) => r.status === "completed");

  async function update(id: string, s: TradeRequest["status"], msg: string) {
    try { await api.updateRequestStatus(id, s); toast(msg); incoming.reload(); } catch (e) { toast((e as Error).message, "error"); }
  }

  return (
    <div>
      <PageTitle title="Ofertas y consultas" subtitle="Ofertas de compra y preguntas sobre tus productos. Los pagos con tarjeta están en Pedidos." />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatTile accent label="Ventas completadas" value={done.length} />
        <StatTile label="Ingresos" value={money(done.reduce((a, r) => a + (r.offer_price ?? 0), 0))} />
        <StatTile label="Pendientes" value={(incoming.data ?? []).filter((r) => r.status === "open").length} />
      </div>
      <div className="mb-4 flex gap-2">
        {([["in", "Recibidas"], ["out", "Mis compras y consultas"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("rounded-full px-4 py-2 text-sm", tab === k ? "bg-ink text-white" : "bg-neutral-100 text-neutral-600")}>{l}</button>
        ))}
      </div>
      {list.loading ? <PageLoader /> : (list.data ?? []).length === 0 ? (
        <EmptyState icon={<Inbox className="h-5 w-5" />} title="Nada por aquí todavía" text={tab === "in" ? "Cuando alguien quiera comprar o pregunte por un producto, aparecerá aquí." : "Tus solicitudes a otros vendedores aparecerán aquí."} />
      ) : (
        <Card className="divide-y divide-neutral-100">
          {list.data!.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Link href={`/producto/${r.product_id}`} className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl">{r.product && <ProductImage src={r.product.images?.[0]} id={r.product.id} category={r.product.category} alt="" iconSize={22} />}</Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium">{r.product?.title ?? "Producto eliminado"}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-neutral-500">{r.kind === "purchase" ? <>Solicitud de compra · <b className="font-mono text-ink">{money(r.offer_price)}</b></> : "Consulta"} · {tab === "in" ? r.buyer_name : "enviada"} · {timeAgo(r.created_at)}</p>
                {r.message && <p className="mt-1 text-sm text-neutral-700">“{r.message}”</p>}
              </div>
              {tab === "in" && r.status === "open" && (
                <div className="flex gap-2">
                  {r.kind === "purchase" && <Button size="sm" onClick={() => update(r.id, "accepted", "Solicitud aceptada")}><Check className="h-4 w-4" />Aceptar</Button>}
                  <Button size="sm" variant="outline" onClick={() => update(r.id, r.kind === "purchase" ? "rejected" : "completed", r.kind === "purchase" ? "Solicitud rechazada" : "Marcada como respondida")}>
                    {r.kind === "purchase" ? <><X className="h-4 w-4" />Rechazar</> : <><Check className="h-4 w-4" />Respondida</>}
                  </Button>
                </div>
              )}
              {tab === "in" && r.status === "accepted" && <Button size="sm" variant="dark" onClick={() => update(r.id, "completed", "Venta completada")}><PackageCheck className="h-4 w-4" />Marcar vendida</Button>}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
