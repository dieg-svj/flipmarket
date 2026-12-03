"use client";
import { ArrowRight, Eye, MousePointerClick, ScanEye, Wallet, ShieldCheck } from "lucide-react";
import { AD_PRODUCTS, PLANS } from "@/lib/constants";
import { cents } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { AdLabel, ButtonLink } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";

export default function FlipAdsPage() {
  const { user } = useAuth();
  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold tracking-wide text-lime-400">FLIP ADS</span>
          <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.03] tracking-[-0.04em] sm:text-7xl">Más ojos en tus productos.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-600">Promociona tus anuncios dentro de FLIPMARKET y mide cada euro: impresiones, clics, visitas y coste de campaña.</p>
          <div className="mt-9 flex justify-center gap-3">
            <ButtonLink href={user ? "/cuenta/promociones/nueva" : "/auth/login?next=/cuenta/promociones/nueva"} size="lg" variant="dark">Crear campaña <ArrowRight className="h-4 w-4" /></ButtonLink>
            <ButtonLink href="/cuenta/promociones" size="lg" variant="outline">Mis resultados</ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {AD_PRODUCTS.map((a, i) => (
            <div key={a.id} className={`flex flex-col rounded-[2rem] border p-6 ${i === 3 ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white"}`}>
              <div className={`grid h-12 w-12 place-items-center rounded-2xl ${i === 3 ? "bg-lime-400 text-ink" : "bg-neutral-100"}`}><Icon name={a.icon} className="h-5 w-5" /></div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">{a.name}</h3>
              <p className={`mt-2 flex-1 text-sm ${i === 3 ? "text-neutral-400" : "text-neutral-600"}`}>{a.description}</p>
              <p className="mt-6 font-mono text-3xl font-semibold">{cents(a.pricePerDayCents)}<span className={`font-sans text-sm font-normal ${i === 3 ? "text-neutral-400" : "text-neutral-500"}`}> /día</span></p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-neutral-500">Descuentos por plan: {PLANS.filter((p) => p.adDiscount).map((p) => `${p.name} −${p.adDiscount * 100} %`).join(" · ")}. Duraciones de 3, 7, 14 o 30 días. IVA no incluido.</p>
      </section>

      <section className="mx-auto mt-24 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Métricas que importan</h2>
          <p className="mt-3 text-neutral-600">Cada impresión se registra cuando tu tarjeta es realmente visible en pantalla; cada clic, cuando alguien la pulsa; cada visita, cuando llega a la ficha desde el anuncio.</p>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[[ScanEye, "Impresiones"], [MousePointerClick, "Clics y CTR"], [Eye, "Visitas al producto"], [Wallet, "Coste por campaña"]].map(([I, l]: any) => (
              <div key={l} className="flex items-center gap-3 rounded-2xl border border-neutral-200 p-4"><I className="h-5 w-5" /><span className="text-sm font-medium">{l}</span></div>
            ))}
          </div>
        </div>
        <div className="rounded-[2rem] bg-neutral-50 p-8">
          <ShieldCheck className="h-7 w-7" />
          <h3 className="mt-4 text-xl font-semibold tracking-tight">Publicidad transparente</h3>
          <p className="mt-2 text-neutral-600">Todos los productos promocionados llevan la etiqueta <AdLabel className="mx-1 align-middle" /> visible. Los compradores siempre saben qué es contenido pagado.</p>
          <p className="mt-4 text-sm text-neutral-500">Los pagos se procesan con Stripe. Una campaña solo se activa cuando el pago se confirma.</p>
        </div>
      </section>
    </div>
  );
}
