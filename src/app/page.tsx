"use client";
import Link from "next/link";
import { ArrowRight, Calculator, Search, Megaphone, Store, TrendingUp, Sparkles, BadgeCheck, Flame, ShieldCheck, Zap } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { CATEGORIES, PLANS } from "@/lib/constants";
import { money } from "@/lib/format";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { AdLabel, ButtonLink, SectionHeader, Badge } from "@/components/ui";
import { calcProfit, SCORE_META } from "@/lib/finance";

export default function Home() {
  const featured = useAsync(() => api.listProducts({ sort: "popular", limit: 8 }));
  const potential = useAsync(() => api.listProducts({ sort: "opportunity", limit: 4 }));
  const fresh = useAsync(() => api.listProducts({ sort: "recent", limit: 4 }));
  const ads = useAsync(() => api.listActiveAds("home_featured"));
  const stores = useAsync(() => api.listStores(4));

  return (
    <>
      <Hero />

      {/* Cinta de categorías */}
      <div className="overflow-hidden border-y border-neutral-200 bg-white py-4">
        <div className="flex w-max animate-marquee gap-10">
          {[...CATEGORIES, ...CATEGORIES, ...CATEGORIES, ...CATEGORIES].map((c, i) => (
            <Link key={i} href={`/explorar?categoria=${c.id}`} className="flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-ink">
              <Icon name={c.icon} className="h-4 w-4" /> {c.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-24 px-4 pt-20 sm:px-6">
        {/* Promocionados */}
        {(ads.loading || (ads.data && ads.data.length > 0)) && (
          <section>
            <SectionHeader
              eyebrow="FLIP ADS"
              title="Productos promocionados"
              action={<span className="hidden items-center gap-2 text-xs text-neutral-500 sm:flex"><AdLabel /> Contenido pagado por vendedores</span>}
            />
            {ads.loading ? <ProductGridSkeleton n={4} /> : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {ads.data!.slice(0, 4).map((c) => <ProductCard key={c.id} p={c.product} campaignId={c.id} />)}
              </div>
            )}
          </section>
        )}

        <section>
          <SectionHeader eyebrow="Tendencia" title="Productos destacados" action={<MoreLink href="/explorar?orden=popular" />} />
          {featured.loading ? <ProductGridSkeleton /> : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {featured.data!.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>

        {/* Potencial de reventa */}
        <section className="relative overflow-hidden rounded-[2.5rem] bg-ink p-6 text-white sm:p-10">
          <div className="bg-grid-dark absolute inset-0 opacity-60" />
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime-400/25 blur-3xl" />
          <div className="relative">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-lime-400"><Flame className="h-4 w-4" /> Mayor potencial de reventa</p>
                <h2 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Compra aquí. Revende con margen.</h2>
                <p className="mt-2 max-w-lg text-sm text-neutral-400">Ordenado por la diferencia entre el precio publicado y el precio de referencia que aporta el vendedor, siempre con su fuente.</p>
              </div>
              <ButtonLink href="/oportunidades" variant="lime-outline">Ver oportunidades <ArrowRight className="h-4 w-4" /></ButtonLink>
            </div>
            {potential.loading ? <ProductGridSkeleton n={4} /> : potential.data!.length === 0 ? (
              <p className="text-sm text-neutral-400">Aún no hay productos con precio de referencia.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {potential.data!.map((p) => <ProductCard key={p.id} p={p} showOpportunity className="border-white/10" />)}
              </div>
            )}
          </div>
        </section>

        <section>
          <SectionHeader eyebrow="Recién publicados" title="Nuevas oportunidades" action={<MoreLink href="/explorar?orden=recent" />} />
          {fresh.loading ? <ProductGridSkeleton n={4} /> : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {fresh.data!.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>

        <section>
          <SectionHeader eyebrow="Explora" title="Categorías populares" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORIES.map((c, i) => (
              <Link key={c.id} href={`/explorar?categoria=${c.id}`} className={`group relative flex h-36 flex-col justify-between overflow-hidden rounded-3xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift ${i === 0 ? "border-ink bg-ink text-white" : i === 2 ? "border-lime-400 bg-lime-400" : "border-neutral-200 bg-white"}`}>
                <Icon name={c.icon} className="h-7 w-7" strokeWidth={1.5} />
                <div className="flex items-end justify-between">
                  <span className="text-lg font-semibold tracking-tight">{c.label}</span>
                  <ArrowRight className="h-4 w-4 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <ToolsSection />

        <section>
          <SectionHeader eyebrow="Comunidad" title="Vendedores destacados" action={<MoreLink href="/vender" label="Abrir tu tienda" />} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(stores.data ?? []).map((s) => (
              <Link key={s.id} href={`/tienda/${s.slug}`} className="group rounded-3xl border border-neutral-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-base font-bold text-lime-400">{s.name.slice(0, 2).toUpperCase()}</div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate font-semibold">{s.name} {s.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-lime-600" />}</p>
                    <p className="text-xs text-neutral-500">{s.location}</p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 text-sm text-neutral-600">{s.description}</p>
                <div className="mt-4 flex gap-4 border-t border-neutral-100 pt-4 text-xs text-neutral-500">
                  <span><b className="font-mono text-ink">{s.product_count}</b> anuncios</span>
                  <span><b className="font-mono text-ink">{s.total_favorites}</b> favoritos</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <DemoStats />

        <PlansTeaser />
      </div>
    </>
  );
}

function MoreLink({ href, label = "Ver todo" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="group flex shrink-0 items-center gap-1 text-sm font-medium text-neutral-600 hover:text-ink">
      {label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

function Hero() {
  const example = calcProfit({ buyPrice: 110, sellPrice: 170, shipping: 6, feePct: 0, feeFixed: 0, otherCosts: 4 });
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="absolute left-1/2 top-[-200px] h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-lime-300/30 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:pt-24">
        <div className="animate-fade-up">
          <Badge tone="outline" className="mb-6 py-1 pl-1 pr-3">
            <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[10px] font-bold uppercase text-ink">Nuevo</span>
            Analizador de productos y FLIP ADS
          </Badge>
          <h1 className="text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
            Compra mejor. <br />
            Vende más. <br />
            <span className="bg-[linear-gradient(transparent_64%,#C6F432_64%,#C6F432_90%,transparent_90%)] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">Descubre oportunidades.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-neutral-600">La plataforma inteligente para encontrar productos, calcular beneficios y hacer crecer tus ventas.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/explorar" size="lg" variant="dark">Explorar productos <ArrowRight className="h-4 w-4" /></ButtonLink>
            <ButtonLink href="/vender" size="lg">Empezar a vender</ButtonLink>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-neutral-500">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-ink" /> Datos privados por usuario</span>
            <span className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-ink" /> Publica en 1 minuto</span>
            <span className="flex items-center gap-1.5"><Calculator className="h-4 w-4 text-ink" /> Calculadora gratis</span>
          </div>
        </div>

        {/* Tarjeta visual de ejemplo */}
        <div className="relative animate-fade-up [animation-delay:.15s]">
          <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-lime-300/40 to-transparent blur-2xl" />
          <div className="relative rounded-[2rem] bg-ink p-6 text-white shadow-lift">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-neutral-400">Calculadora · ejemplo</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-neutral-300">Demostración</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[["Compra", 110], ["Venta", 170], ["Envío", 6], ["Otros", 4]].map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-white/5 p-3">
                  <p className="text-xs text-neutral-500">{l}</p>
                  <p className="font-mono text-lg">{money(v as number)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl bg-lime-400 p-5 text-ink">
              <p className="text-xs font-semibold uppercase tracking-wider">Beneficio neto</p>
              <p className="font-mono text-4xl font-semibold tracking-tight">{money(example.netProfit)}</p>
              <div className="mt-3 flex gap-4 text-sm">
                <span>Margen <b className="font-mono">{example.marginPct!.toFixed(1)} %</b></span>
                <span>ROI <b className="font-mono">{example.roiPct!.toFixed(1)} %</b></span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${SCORE_META[example.score].tone}`}>{SCORE_META[example.score].label}</span>
              <Link href="/herramientas/calculadora" className="flex items-center gap-1 text-lime-400 hover:underline">Probar calculadora <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ToolsSection() {
  const tools = [
    { href: "/herramientas/calculadora", icon: Calculator, title: "Calculadora de beneficios", text: "Beneficio neto, margen, ROI y precio mínimo de venta en tiempo real." },
    { href: "/herramientas/analizador", icon: Search, title: "Analizador de productos", text: "Compara precios de referencia de fuentes conectadas y detecta oportunidades." },
    { href: "/flip-ads", icon: Megaphone, title: "FLIP ADS", text: "Promociona tus productos en portada y categorías con métricas reales." },
    { href: "/vender", icon: Store, title: "Tu tienda", text: "Perfil público, inventario, visitas, favoritos y estadísticas." },
  ];
  return (
    <section>
      <SectionHeader eyebrow="Herramientas" title="Todo lo que un revendedor necesita" />
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map((t, i) => (
          <Link key={t.href} href={t.href} className="group relative overflow-hidden rounded-3xl border border-neutral-200 bg-white p-7 transition hover:border-ink">
            <div className={`mb-6 grid h-12 w-12 place-items-center rounded-2xl ${i === 0 ? "bg-lime-400" : "bg-ink text-lime-400"}`}>
              <t.icon className="h-5 w-5" />
            </div>
            <h3 className="text-xl font-semibold tracking-tight">{t.title}</h3>
            <p className="mt-2 max-w-sm text-sm text-neutral-600">{t.text}</p>
            <ArrowRight className="absolute right-7 top-7 h-5 w-5 text-neutral-300 transition group-hover:translate-x-1 group-hover:text-ink" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function DemoStats() {
  const stats = [
    { v: "12.480", l: "Productos analizados", icon: Search },
    { v: "38 %", l: "ROI medio calculado", icon: TrendingUp },
    { v: "2.150", l: "Tiendas activas", icon: Store },
    { v: "4,2 M", l: "Impresiones FLIP ADS", icon: Sparkles },
  ];
  return (
    <section className="rounded-[2.5rem] border border-neutral-200 bg-neutral-50 p-6 sm:p-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">FLIPMARKET en cifras</h2>
        <Badge tone="amber">Cifras de ejemplo · solo demostración, no son datos reales</Badge>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.l} className="rounded-3xl bg-white p-5 shadow-card">
            <s.icon className="h-5 w-5 text-neutral-400" />
            <p className="mt-4 font-mono text-3xl font-semibold tracking-tight">{s.v}</p>
            <p className="mt-1 text-sm text-neutral-500">{s.l}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function PlansTeaser() {
  return (
    <section className="grid items-center gap-10 lg:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Planes</p>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Empieza gratis. Escala cuando vendas más.</h2>
        <p className="mt-3 max-w-md text-neutral-600">Free para probar, Pro para revendedores activos y Business para tiendas con volumen. Cambia o cancela cuando quieras.</p>
        <ButtonLink href="/precios" variant="dark" className="mt-6">Comparar planes <ArrowRight className="h-4 w-4" /></ButtonLink>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`rounded-3xl border p-5 ${p.highlight ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white"}`}>
            <p className="text-sm font-semibold">{p.name}</p>
            <p className="mt-3 font-mono text-2xl font-semibold">{p.priceMonthly ? `${p.priceMonthly.toFixed(2).replace(".", ",")} €` : "0 €"}</p>
            <p className={`text-xs ${p.highlight ? "text-neutral-400" : "text-neutral-500"}`}>/mes</p>
            <p className={`mt-4 text-xs ${p.highlight ? "text-lime-300" : "text-neutral-600"}`}>Hasta {p.maxListings} anuncios</p>
          </div>
        ))}
      </div>
    </section>
  );
}
