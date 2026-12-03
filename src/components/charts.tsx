"use client";
import { useState } from "react";
import type { DailyPoint } from "@/lib/types";
import { cn } from "./ui";

/** Barras diarias, una serie. Barra con tooltip al pasar el ratón; la última en lima. */
export function DailyBars({ data, height = 180, unit = "visitas", dark }: { data: DailyPoint[]; height?: number; unit?: string; dark?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const ticks = [max, Math.round(max / 2), 0];
  return (
    <div className="relative">
      <div className="flex gap-2" style={{ height }}>
        <div className={cn("flex flex-col justify-between py-0.5 text-right font-mono text-[10px]", dark ? "text-neutral-500" : "text-neutral-400")}>
          {ticks.map((t, i) => <span key={i}>{t}</span>)}
        </div>
        <div className="relative flex flex-1 items-end gap-[2px]">
          {[0, 0.5, 1].map((f) => (
            <div key={f} className={cn("absolute left-0 right-0 border-t", dark ? "border-white/10" : "border-neutral-100")} style={{ bottom: `${f * 100}%` }} />
          ))}
          {data.map((d, i) => (
            <div key={d.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div
                className={cn(
                  "w-full rounded-t-[4px] transition-all duration-300",
                  i === data.length - 1 || hover === i ? "bg-lime-400" : dark ? "bg-white/25" : "bg-ink",
                )}
                style={{ height: `${Math.max(d.value ? 3 : 0, (d.value / max) * 100)}%` }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-xs text-white shadow-lift">
                  <span className="font-mono font-semibold">{d.value}</span> {unit}
                  <span className="block text-[10px] text-neutral-400">{new Date(d.date).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className={cn("ml-7 mt-2 flex justify-between font-mono text-[10px]", dark ? "text-neutral-500" : "text-neutral-400")}>
        <span>{data[0] && new Date(data[0].date).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</span>
        <span>Hoy</span>
      </div>
    </div>
  );
}

/** Desglose tipo cascada: una fila por concepto, etiquetada (la identidad no depende del color). */
export function BreakdownBars({ rows, total }: { rows: { label: string; value: number; tone?: "ink" | "lime" | "red" | "muted" }[]; total: number }) {
  const tones = { ink: "bg-ink", lime: "bg-lime-400", red: "bg-red-500", muted: "bg-neutral-300" };
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-neutral-600">{r.label}</span>
            <span className="font-mono font-medium tabular-nums">{r.value.toLocaleString("es-ES", { style: "currency", currency: "EUR" })}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
            <div className={cn("h-full rounded-full transition-all duration-500", tones[r.tone ?? "ink"])} style={{ width: `${total > 0 ? Math.min(100, (Math.abs(r.value) / total) * 100) : 0}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Indicador semicircular 0–100. */
export function Gauge({ value, label, sub }: { value: number; label: string; sub?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const r = 80;
  const c = Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 115" className="w-full max-w-[240px]" role="img" aria-label={`${label}: ${Math.round(v)} de 100`}>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#EDEDE8" strokeWidth="16" strokeLinecap="round" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={v < 15 ? "#DC2626" : "#C6F432"} strokeWidth="16" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)" }} />
        <text x="100" y="92" textAnchor="middle" className="fill-ink font-mono" fontSize="30" fontWeight="600">{Math.round(v)}</text>
      </svg>
      <p className="-mt-1 text-sm font-semibold">{label}</p>
      {sub && <p className="text-xs text-neutral-500">{sub}</p>}
    </div>
  );
}

/** Barra de progreso horizontal sencilla. */
export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-neutral-100", className)}>
      <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}
