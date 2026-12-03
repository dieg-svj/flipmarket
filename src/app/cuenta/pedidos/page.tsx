"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PackageCheck, ShoppingBag, Truck } from "lucide-react";
import { PageTitle, StatusBadge } from "@/components/DashboardShell";
import { ProductImage } from "@/components/ProductArt";
import { Button, Card, EmptyState, Field, Input, Modal, PageLoader, StatTile, cn, useToast } from "@/components/ui";
import { api } from "@/lib/data";
import { cents, date } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useAsync } from "@/lib/useAsync";

type View = "ventas" | "compras";

export default function OrdersPage() {
  const toast = useToast();
  const [view, setView] = useState<View>("ventas");
  const [shipping, setShipping] = useState<Order | null>(null);
  const [tracking, setTracking] = useState("");
  const [busy, setBusy] = useState(false);
  const sold = useAsync(() => api.listOrders("seller"));
  const bought = useAsync(() => api.listOrders("buyer"));

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    if (sp.get("vista") === "compras") setView("compras");
    if (sp.get("ok")) toast("¡Pago completado! Tu pedido aparecerá aquí en unos segundos.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = view === "ventas" ? sold : bought;
  const earned = (sold.data ?? []).filter((o) => o.status !== "refunded" && o.status !== "refund_pending").reduce((a, o) => a + o.amount_cents - o.fee_cents, 0);

  async function ship() {
    if (!shipping) return;
    setBusy(true);
    try { await api.markOrderShipped(shipping.id, tracking); toast("Pedido marcado como enviado"); setShipping(null); sold.reload(); }
    catch (e) { toast((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function delivered(o: Order) {
    try { await api.markOrderDelivered(o.id); toast("¡Gracias! Pedido marcado como recibido"); bought.reload(); }
    catch (e) { toast((e as Error).message, "error"); }
  }

  return (
    <div>
      <PageTitle title="Pedidos" subtitle="Ventas y compras pagadas con tarjeta en FLIPMARKET." />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatTile accent label="Vendidos" value={(sold.data ?? []).filter((o) => !o.status.startsWith("refund")).length} />
        <StatTile label="Por enviar" value={(sold.data ?? []).filter((o) => o.status === "paid").length} />
        <StatTile label="Recibes" value={cents(earned)} sub="tras la comisión" />
      </div>
      <div className="mb-4 flex gap-2">
        {([["ventas", "Mis ventas"], ["compras", "Mis compras"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={cn("rounded-full px-4 py-2 text-sm", view === k ? "bg-ink text-white" : "bg-neutral-100 text-neutral-600")}>{l}</button>
        ))}
      </div>

      {list.loading ? <PageLoader /> : (list.data ?? []).length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-5 w-5" />} title="Todavía no hay pedidos"
          text={view === "ventas" ? "Cuando alguien compre uno de tus productos con tarjeta, aparecerá aquí con la dirección de envío." : "Los productos que compres con tarjeta aparecerán aquí."} />
      ) : (
        <Card className="divide-y divide-neutral-100">
          {list.data!.map((o) => (
            <div key={o.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
              <Link href={o.product_id ? `/producto/${o.product_id}` : "#"} className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-neutral-100">
                {o.product && <ProductImage src={o.product.images?.[0]} id={o.product.id} category={o.product.category} alt="" iconSize={22} />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium">{o.product_title || o.product?.title || "Producto"}</p>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-xs text-neutral-500">
                  {date(o.created_at)} · Pagado <b className="font-mono text-ink">{cents(o.amount_cents)}</b>
                  {view === "ventas" && <> · Recibes <b className="font-mono text-ink">{cents(o.amount_cents - o.fee_cents)}</b></>}
                </p>
                {view === "ventas" && (o.shipping_name || o.shipping_address) && (
                  <p className="mt-2 rounded-2xl bg-neutral-50 p-3 text-sm text-neutral-700"><b>Enviar a:</b> {o.shipping_name}{o.shipping_address && <>, {o.shipping_address}</>}{o.buyer_email && <> · {o.buyer_email}</>}</p>
                )}
                {o.tracking && <p className="mt-1 text-xs text-neutral-500">Seguimiento: <span className="font-mono">{o.tracking}</span></p>}
                {o.status === "refunded" && <p className="mt-1 text-xs text-neutral-500">El producto ya se había vendido; el pago se ha devuelto íntegramente.</p>}
              </div>
              {view === "ventas" && o.status === "paid" && <Button size="sm" variant="dark" onClick={() => { setTracking(""); setShipping(o); }}><Truck className="h-4 w-4" />Marcar enviado</Button>}
              {view === "compras" && o.status === "shipped" && <Button size="sm" onClick={() => delivered(o)}><PackageCheck className="h-4 w-4" />Lo he recibido</Button>}
            </div>
          ))}
        </Card>
      )}

      <Modal open={!!shipping} onClose={() => setShipping(null)} title="Marcar como enviado">
        <div className="space-y-4">
          <Field label="Número de seguimiento (opcional)" hint="Así el comprador puede seguir su paquete.">
            <Input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={200} placeholder="Ej.: Correos PQ4B6C0123456" />
          </Field>
          <Button variant="dark" className="w-full" loading={busy} onClick={ship}>Confirmar envío</Button>
        </div>
      </Modal>
    </div>
  );
}
