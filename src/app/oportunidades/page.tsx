"use client";
import Link from "next/link";
import { useState } from "react";
import { Calculator, Info, TrendingUp } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { CATEGORIES, categoryLabel } from "@/lib/constants";
import { money, pct } from "@/lib/format";
import { calcProfit, SCORE_META } from "@/lib/finance";
import { ProductImage } from "@/components/ProductArt";
import { ProductGridSkeleton } from "@/components/ProductCard";
import { EmptyState, Notice, Select, cn } from "@/components/ui";

export default function OpportunitiesPage() {
  const [cat, setCat] = useState("");
  const [ship, setShip] = useState(6);
  const [fee, setFee] = useState(10);
  const list = useAsync(() => api.listProducts({ sort: "opportunity", category: cat as any }), [cat]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500"><TrendingUp className="h-4 w-4" /> Oportunidades</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Productos con potencial de reventa</h1>
          <p className="mt-2 max-w-2xl text-neutral-500">Calculamos el beneficio estimado con tus propios supuestos de envío y comisión sobre el precio de referencia que indica cada vendedor.</p>
        </div>
        <div className="flex flex-wrap gap-3 rounded-3xl border border-neutral-200 p-3">
          <label className="text-xs text-neutral-500">Categoría
            <Select value={cat} onChange={(e) => setCat(e.target.value)} className="mt-1 h-10 py-2">
              <option value="">Todas</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </Select>
          </label>
          <label className="text-xs text-neutral-500">Envío (€)
            <input type="number" min={0} value={ship} onChange={(e) => setShip(Number(e.target.value) || 0)} className="mt-1 block h-10 w-24 rounded-2xl border border-neutral-200 px-3 text-base text-ink sm:text-sm" />
          </label>
          <label className="text-xs text-neutral-500">Comisión venta (%)
            <input type="number" min={0} max={50} value={fee} onChange={(e) => setFee(Number(e.target.value) || 0)} className="mt-1 block h-10 w-24 rounded-2xl border border-neutral-200 px-3 text-base text-ink sm:text-sm" />
          </label>
        </div>
      </div>

      <Notice className="mb-6"><b>Cómo leer esto:</b> el precio de referencia lo aporta el vendedor junto con su fuente; FLIPMARKET no lo verifica. Úsalo como punto de partida y contrasta con el <Link href="/herramientas/analizador" className="underline">Analizador</Link>.</Notice>

      {list.loading ? <ProductGridSkeleton n={6} /> : list.data!.length === 0 ? (
        <EmptyState title="No hay oportunidades en esta categoría" text="Ningún producto tiene precio de referencia todavía." />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-neutral-200">
          <div className="hidden grid-cols-[2.4fr_1fr_1fr_1fr_1fr_1.1fr] gap-4 bg-neutral-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 md:grid">
            <span>Producto</span><span className="text-right">Compra</span><span className="text-right">Ref. reventa</span><span className="text-right">Beneficio est.</span><span className="text-right">ROI</span><span className="text-right">Indicador</span>
          </div>
          {list.data!.map((p) => {
            const r = calcProfit({ buyPrice: p.price, sellPrice: p.ref_resale_price!, shipping: ship, feePct: fee, feeFixed: 0, otherCosts: 0 });
            return (
              <Link key={p.id} href={`/producto/${p.id}`} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-neutral-100 px-5 py-4 transition hover:bg-neutral-50 md:grid-cols-[2.4fr_1fr_1fr_1fr_1fr_1.1fr]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl"><ProductImage src={p.images[0]} id={p.id} category={p.category} alt="" iconSize={24} /></div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="text-xs text-neutral-500">{categoryLabel(p.category)} · {p.store?.name}</p>
                    <p className="mt-1 font-mono text-sm md:hidden">{money(p.price)} → {money(p.ref_resale_price)} · <b>{money(r.netProfit)}</b></p>
                  </div>
                </div>
                <span className="hidden text-right font-mono md:block">{money(p.price)}</span>
                <span className="hidden text-right font-mono text-neutral-500 md:block">{money(p.ref_resale_price)}</span>
                <span className={cn("hidden text-right font-mono font-semibold md:block", r.netProfit < 0 && "text-red-600")}>{money(r.netProfit)}</span>
                <span className="hidden text-right font-mono md:block">{pct(r.roiPct, 0)}</span>
                <span className="text-right"><span className={cn("inline-block rounded-full px-2.5 py-1 text-xs font-semibold", SCORE_META[r.score].tone)}>{SCORE_META[r.score].label}</span></span>
              </Link>
            );
          })}
        </div>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-xs text-neutral-500"><Calculator className="h-3.5 w-3.5" /> ¿Quieres afinar? Abre cualquier producto y pulsa «Calcular».</p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500"><Info className="h-3.5 w-3.5" /> Indicador: alta = ROI ≥ 40 % y beneficio ≥ 15 €; media = ROI ≥ 15 %.</p>
    </div>
  );
}
