"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, Link2, Lock, CheckCircle2, Plug, AlertTriangle, CircleSlash, ExternalLink, Store } from "lucide-react";
import { api } from "@/lib/data";
import { useAuth } from "@/components/AuthProvider";
import { summarize, type ProviderResult } from "@/lib/pricing/types";
import { calcProfit, SCORE_META } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Gauge } from "@/components/charts";
import { Badge, Button, ButtonLink, Card, EmptyState, Input, Notice, cn } from "@/components/ui";

interface AnalyzeResponse { query: string; fromUrl: boolean; host?: string; results: ProviderResult[] }

export default function AnalyzerPage() {
  const { user, loading } = useAuth();
  const allowed = user && user.plan !== "free";
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Herramienta</p>
        <Badge tone="dark">Pro</Badge>
      </div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Analizador de productos</h1>
      <p className="mb-8 mt-2 max-w-2xl text-neutral-500">Escribe un producto o pega una URL. Consultamos las fuentes de precios conectadas y los anuncios de FLIPMARKET. Si no hay datos reales, te lo decimos: nunca inventamos precios.</p>
      {loading ? null : !user ? (
        <Gate title="Inicia sesión para usar el analizador" text="El analizador está incluido en los planes Pro y Business." cta={<ButtonLink href="/auth/login?next=/herramientas/analizador" variant="dark">Iniciar sesión</ButtonLink>} />
      ) : !allowed ? (
        <Gate title="Disponible en Pro y Business" text="Mejora tu plan para analizar productos, comparar precios y ver indicadores de oportunidad." cta={<ButtonLink href="/precios" variant="dark">Ver planes</ButtonLink>} />
      ) : (
        <Analyzer />
      )}
    </div>
  );
}

function Gate({ title, text, cta }: { title: string; text: string; cta: React.ReactNode }) {
  return <EmptyState icon={<Lock className="h-5 w-5" />} title={title} text={text} action={cta} />;
}

function Analyzer() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<AnalyzeResponse | null>(null);
  const [internal, setInternal] = useState<Product[]>([]);
  const [buy, setBuy] = useState("");
  const [sell, setSell] = useState("");
  const [ship, setShip] = useState("");
  const [fee, setFee] = useState("10");

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (input.trim().length < 2) return;
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error al analizar");
      setRes(j);
      const words = (j.query as string).split(/\s+/).filter((w) => w.length > 2).slice(0, 3);
      const found = words.length ? await api.listProducts({ q: words[0], limit: 30 }) : [];
      const inner = found.filter((p) => words.every((w) => (p.title + " " + p.description).toLowerCase().includes(w.toLowerCase()))).slice(0, 8);
      setInternal(inner.length ? inner : found.slice(0, 8));
      const ext = summarize(j.results.flatMap((x: ProviderResult) => x.items.map((i) => i.price)));
      setSell(ext ? ext.median.toFixed(2) : "");
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const external = res ? summarize(res.results.flatMap((r) => r.items.map((i) => i.price))) : null;
  const internalSum = summarize(internal.map((p) => p.price));
  const anyConnected = res?.results.some((r) => r.status !== "not_configured");
  const calc = calcProfit({ buyPrice: Number(buy) || 0, sellPrice: Number(sell) || 0, shipping: Number(ship) || 0, feePct: Number(fee) || 0, feeFixed: 0, otherCosts: 0 });
  const hasCalc = Number(buy) > 0 && Number(sell) > 0;

  return (
    <div className="space-y-6">
      <form onSubmit={run} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          {/^https?:\/\//.test(input) ? <Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" /> : <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />}
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ej.: consola portátil híbrida, o https://…" className="h-14 rounded-full pl-11 text-base" maxLength={500} aria-label="Producto o URL" />
        </div>
        <Button type="submit" variant="dark" size="lg" loading={busy} className="h-14">Analizar</Button>
      </form>
      {err && <Notice tone="warn">{err}</Notice>}

      {res && (
        <>
          <p className="text-sm text-neutral-500">
            Búsqueda: <b className="text-ink">«{res.query}»</b>
            {res.fromUrl && <> · extraída de la URL de <b>{res.host}</b> (no descargamos ni copiamos páginas de terceros)</>}
          </p>

          <div className="grid gap-4 lg:grid-cols-3">
            {res.results.map((r) => <ProviderCard key={r.provider} r={r} />)}
          </div>

          {!anyConnected && (
            <Notice tone="pending" title="No hay fuentes de precios externas conectadas">
              Sin una API de precios configurada no podemos mostrar precios de mercado reales para este producto. Puedes introducir manualmente el precio de venta que hayas comprobado tú.
            </Notice>
          )}

          <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
            <Card className="p-6">
              <h2 className="text-lg font-semibold tracking-tight">Comparación de precios</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <SummaryBox title="Fuentes externas" sum={external} empty="Sin datos reales de fuentes externas" />
                <SummaryBox title="Anuncios en FLIPMARKET" sum={internalSum} empty="No hay anuncios comparables en FLIPMARKET" note={internal.some((p) => p.is_demo) ? "Incluye anuncios de demostración" : undefined} />
              </div>
              {internal.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Store className="h-4 w-4" /> Anuncios similares en FLIPMARKET</p>
                  <ul className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200">
                    {internal.map((p) => (
                      <li key={p.id}><Link href={`/producto/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-neutral-50"><span className="truncate">{p.title}</span><span className="font-mono">{money(p.price)}</span></Link></li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="text-lg font-semibold tracking-tight">Tu margen potencial</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Mini label="Comprarías por (€)" v={buy} set={setBuy} />
                <Mini label="Venderías por (€)" v={sell} set={setSell} hint={external ? "Mediana de fuentes" : "Introdúcelo tú"} />
                <Mini label="Envío (€)" v={ship} set={setShip} />
                <Mini label="Comisión (%)" v={fee} set={setFee} />
              </div>
              <div className="mt-5 rounded-2xl bg-neutral-50 p-4">
                <Gauge value={hasCalc ? Math.max(0, Math.min(100, (calc.roiPct ?? 0) * 1.2 + 20)) : 0} label={hasCalc ? SCORE_META[calc.score].label : SCORE_META.sin_datos.label} sub={hasCalc ? `Beneficio ${money(calc.netProfit)} · ROI ${pct(calc.roiPct)}` : "Faltan precio de compra y de venta"} />
              </div>
              <ul className="mt-4 space-y-1 text-xs text-neutral-500">
                <li>Costes adicionales identificados: comisión {money(calc.fees)}, envío {money(Number(ship) || 0)}.</li>
                <li>Precio mínimo de venta: <b className="font-mono text-ink">{money(calc.breakEven)}</b></li>
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function ProviderCard({ r }: { r: ProviderResult }) {
  const meta = {
    ok: { icon: CheckCircle2, cls: "border-lime-400 bg-lime-50", label: `${r.items.length} resultados` },
    empty: { icon: CircleSlash, cls: "border-neutral-200 bg-white", label: "Sin resultados" },
    error: { icon: AlertTriangle, cls: "border-amber-200 bg-amber-50", label: "Error" },
    not_configured: { icon: Plug, cls: "border-dashed border-neutral-300 bg-white", label: "Pendiente de configuración" },
  }[r.status];
  const s = summarize(r.items.map((i) => i.price));
  return (
    <div className={cn("rounded-3xl border p-5", meta.cls)}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{r.label}</p>
        <meta.icon className="h-5 w-5 shrink-0" />
      </div>
      <p className="mt-1 text-xs text-neutral-500">{meta.label} · {r.priceKind === "sold" ? "ventas cerradas" : "precios publicados, no ventas"}</p>
      {r.message && <p className="mt-2 text-xs text-neutral-600">{r.message}</p>}
      {s && <p className="mt-3 font-mono text-sm">Mín. {money(s.min)} · Med. <b>{money(s.median)}</b> · Máx. {money(s.max)}</p>}
      {r.items.slice(0, 3).map((i, k) => (
        <a key={k} href={i.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 flex items-center justify-between gap-2 text-xs hover:underline">
          <span className="truncate">{i.title}</span><span className="flex shrink-0 items-center gap-1 font-mono">{money(i.price)}<ExternalLink className="h-3 w-3" /></span>
        </a>
      ))}
    </div>
  );
}

function SummaryBox({ title, sum, empty, note }: { title: string; sum: ReturnType<typeof summarize>; empty: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">{title}</p>
      {sum ? (
        <>
          <p className="mt-2 font-mono text-2xl font-semibold">{money(sum.median)}</p>
          <p className="text-xs text-neutral-500">mediana de {sum.count} · {money(sum.min)} – {money(sum.max)}</p>
        </>
      ) : <p className="mt-2 text-sm text-neutral-500">{empty}</p>}
      {note && <p className="mt-2 text-[11px] text-amber-700">{note}</p>}
    </div>
  );
}

function Mini({ label, v, set, hint }: { label: string; v: string; set: (s: string) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-neutral-600">{label}</span>
      <input type="number" min="0" step="0.01" value={v} onChange={(e) => set(e.target.value)} className="w-full rounded-xl border border-neutral-200 px-3 py-2 font-mono text-base sm:text-sm focus:border-ink focus:outline-none" />
      {hint && <span className="mt-0.5 block text-[10px] text-neutral-400">{hint}</span>}
    </label>
  );
}
