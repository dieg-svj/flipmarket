"use client";
import { useEffect, useMemo, useState } from "react";
import { RotateCcw, TrendingUp, Target, Percent, Wallet } from "lucide-react";
import { calcProfit, FEE_PRESETS, SCORE_META, type ProfitInput } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import { BreakdownBars, Gauge } from "./charts";
import { Card, cn } from "./ui";

const DEFAULT: ProfitInput = { buyPrice: 0, sellPrice: 0, shipping: 0, feePct: 0, feeFixed: 0, otherCosts: 0 };

export function ProfitCalculator({ initial, compact }: { initial?: Partial<ProfitInput>; compact?: boolean }) {
  const [v, setV] = useState<Record<keyof ProfitInput, string>>(() => {
    const base = { ...DEFAULT, ...initial };
    return Object.fromEntries(Object.entries(base).map(([k, x]) => [k, x ? String(x) : ""])) as any;
  });
  useEffect(() => {
    if (initial) setV((s) => ({ ...s, ...Object.fromEntries(Object.entries(initial).map(([k, x]) => [k, x ? String(x) : ""])) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.buyPrice, initial?.sellPrice]);

  const input: ProfitInput = useMemo(() => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Math.max(0, Number(String(x).replace(",", ".")) || 0)])) as any, [v]);
  const r = calcProfit(input);
  const loss = r.netProfit < 0;
  const set = (k: keyof ProfitInput) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const hasData = input.sellPrice > 0;

  const fields: { k: keyof ProfitInput; label: string; suffix: string; hint?: string }[] = [
    { k: "buyPrice", label: "Precio de compra", suffix: "€" },
    { k: "sellPrice", label: "Precio de venta estimado", suffix: "€" },
    { k: "shipping", label: "Coste de envío", suffix: "€", hint: "Lo que pagas tú" },
    { k: "otherCosts", label: "Otros gastos", suffix: "€", hint: "Embalaje, limpieza, reparación…" },
    { k: "feePct", label: "Comisión de la plataforma", suffix: "%" },
    { k: "feeFixed", label: "Comisión fija por venta", suffix: "€" },
  ];

  return (
    <div className={cn("grid gap-6", !compact && "lg:grid-cols-[.95fr_1.05fr]")}>
      <Card className="p-6 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Datos de la operación</h2>
          <button onClick={() => setV(Object.fromEntries(Object.keys(DEFAULT).map((k) => [k, ""])) as any)} className="flex items-center gap-1 text-xs text-neutral-500 hover:text-ink"><RotateCcw className="h-3.5 w-3.5" /> Reiniciar</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <label key={f.k} className="block">
              <span className="mb-1.5 block text-sm font-medium">{f.label}</span>
              <div className="relative">
                <input inputMode="decimal" type="number" step="0.01" min="0" value={v[f.k]} onChange={set(f.k)} placeholder="0" className="w-full rounded-2xl border border-neutral-200 bg-white py-3 pl-4 pr-10 font-mono text-base transition focus:border-ink focus:outline-none focus:ring-4 focus:ring-lime-400/30" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-neutral-400">{f.suffix}</span>
              </div>
              {f.hint && <span className="mt-1 block text-xs text-neutral-400">{f.hint}</span>}
            </label>
          ))}
        </div>
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-neutral-500">Comisiones de partida (edítalas según tu plataforma)</p>
          <div className="flex flex-wrap gap-2">
            {FEE_PRESETS.map((p) => (
              <button key={p.id} onClick={() => setV((s) => ({ ...s, feePct: String(p.feePct), feeFixed: String(p.feeFixed) }))} className={cn("rounded-full border px-3 py-1.5 text-xs transition", Number(v.feePct) === p.feePct && Number(v.feeFixed || 0) === p.feeFixed ? "border-ink bg-ink text-white" : "border-neutral-200 hover:border-neutral-400")}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="space-y-6">
        <div className={cn("relative overflow-hidden rounded-3xl p-6 sm:p-7 transition-colors duration-500", loss ? "bg-red-600 text-white" : "bg-ink text-white")}>
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime-400/20 blur-3xl" />
          <p className="relative text-sm text-white/60">Beneficio neto estimado</p>
          <p className={cn("relative mt-1 font-mono text-5xl font-semibold tracking-tight sm:text-6xl", !loss && hasData && "text-lime-400")}>{money(r.netProfit)}</p>
          <div className="relative mt-6 grid grid-cols-3 gap-3">
            <Kpi icon={<Percent className="h-4 w-4" />} label="Margen" value={pct(r.marginPct)} />
            <Kpi icon={<TrendingUp className="h-4 w-4" />} label="Rentabilidad (ROI)" value={pct(r.roiPct)} />
            <Kpi icon={<Target className="h-4 w-4" />} label="Precio mínimo" value={money(r.breakEven)} />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-[1fr_1.2fr]">
          <Card className="flex flex-col items-center justify-center p-6">
            <Gauge value={hasData ? Math.max(0, Math.min(100, (r.roiPct ?? 0) * 1.2 + 20)) : 0} label={SCORE_META[r.score].label} sub={hasData ? `ROI ${pct(r.roiPct)}` : "Introduce el precio de venta"} />
          </Card>
          <Card className="p-6">
            <p className="mb-4 flex items-center gap-2 text-sm font-semibold"><Wallet className="h-4 w-4" /> ¿A dónde va el dinero de la venta?</p>
            <BreakdownBars
              total={Math.max(input.sellPrice, r.totalCosts)}
              rows={[
                { label: "Compra", value: input.buyPrice, tone: "ink" },
                { label: "Envío", value: input.shipping, tone: "muted" },
                { label: "Comisiones", value: r.fees, tone: "muted" },
                { label: "Otros gastos", value: input.otherCosts, tone: "muted" },
                { label: loss ? "Pérdida" : "Beneficio", value: r.netProfit, tone: loss ? "red" : "lime" },
              ]}
            />
          </Card>
        </div>
        {hasData && r.breakEven != null && (
          <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
            Para no perder dinero debes vender por al menos <b className="font-mono text-ink">{money(r.breakEven)}</b>.{" "}
            {!loss ? <>Tienes un colchón de <b className="font-mono text-ink">{money(input.sellPrice - r.breakEven)}</b> para negociar.</> : <>Te faltan <b className="font-mono text-red-600">{money(r.breakEven - input.sellPrice)}</b>.</>}
          </p>
        )}
      </div>
    </div>
  );
}

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[.06] p-3">
      <p className="flex items-center gap-1 text-[11px] text-white/60">{icon}<span className="truncate">{label}</span></p>
      <p className="mt-1 font-mono text-base font-semibold sm:text-lg">{value}</p>
    </div>
  );
}
