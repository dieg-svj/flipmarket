"use client";
import { ArrowRight, Camera, BarChart3, Megaphone, Store, Check, Boxes } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ButtonLink } from "@/components/ui";
import { PLANS } from "@/lib/constants";

const steps = [
  { icon: Store, title: "Crea tu tienda", text: "Nombre, foto, descripción y URL propia en flipmarket/tienda/tu-marca." },
  { icon: Camera, title: "Publica productos", text: "Fotos, precio, estado y categoría. Guarda tu coste de compra en privado." },
  { icon: BarChart3, title: "Mide y optimiza", text: "Visitas, favoritos y solicitudes. Sabes qué funciona y qué no." },
  { icon: Megaphone, title: "Acelera con FLIP ADS", text: "Promociona en portada o categorías cuando quieras más visibilidad." },
];

export default function SellPage() {
  const { user } = useAuth();
  const cta = !user ? "/auth/registro?rol=seller" : "/cuenta/tienda";
  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -left-20 bottom-0 h-96 w-96 rounded-full bg-lime-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[.18em] text-lime-400">Vender en FLIPMARKET</p>
            <h1 className="text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl">Tu tienda de reventa, <span className="text-lime-400">profesional</span> desde el primer día.</h1>
            <p className="mt-6 max-w-lg text-lg text-neutral-400">Publica gratis tus primeros 3 anuncios, gestiona inventario y entiende tus números con herramientas pensadas para revendedores.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href={cta} size="lg">Empezar a vender <ArrowRight className="h-4 w-4" /></ButtonLink>
              <ButtonLink href="/precios" size="lg" variant="lime-outline">Ver planes</ButtonLink>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 self-center">
            {steps.map((s, i) => (
              <div key={s.title} className={`rounded-3xl p-5 ${i === 1 ? "bg-lime-400 text-ink" : "bg-white/[.06]"}`}>
                <s.icon className="h-6 w-6" />
                <p className="mt-6 font-semibold">{i + 1}. {s.title}</p>
                <p className={`mt-1 text-sm ${i === 1 ? "text-ink/70" : "text-neutral-400"}`}>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-3">
          {[
            { icon: Boxes, t: "Inventario", d: "Stock, estados (activo, pausado, vendido), coste de compra privado y beneficio por producto." },
            { icon: BarChart3, t: "Estadísticas", d: "Visitas diarias reales, favoritos, ranking de productos y solicitudes de compra." },
            { icon: Megaphone, t: "Promoción", d: "Campañas FLIP ADS con impresiones, clics, visitas y coste, siempre identificadas como publicidad." },
          ].map((f) => (
            <div key={f.t}>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-lime-400"><f.icon className="h-5 w-5" /></div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{f.t}</h3>
              <p className="mt-2 text-neutral-600">{f.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-16 rounded-[2rem] border border-neutral-200 p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Anuncios activos por plan</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-neutral-50 p-4">
                <Check className="h-5 w-5 text-lime-600" />
                <div><p className="font-semibold">{p.name}</p><p className="text-sm text-neutral-500">Hasta {p.maxListings} anuncios</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
