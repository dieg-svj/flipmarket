import Link from "next/link";
import { ArrowRight, Calculator, Search, Megaphone, BarChart3 } from "lucide-react";

export const metadata = { title: "Herramientas" };

const tools = [
  { href: "/herramientas/calculadora", icon: Calculator, title: "Calculadora de beneficios", text: "Introduce compra, venta, envío, comisiones y gastos. Obtén beneficio, margen, ROI y precio mínimo al instante.", tag: "Gratis" },
  { href: "/herramientas/analizador", icon: Search, title: "Analizador de productos", text: "Busca un producto o pega una URL. Consulta precios de referencia de las fuentes conectadas y compara márgenes.", tag: "Pro" },
  { href: "/cuenta/estadisticas", icon: BarChart3, title: "Estadísticas de ventas", text: "Visitas diarias, favoritos, productos más vistos y solicitudes de compra de tu tienda.", tag: "Vendedores" },
  { href: "/flip-ads", icon: Megaphone, title: "FLIP ADS", text: "Promociona productos y mide impresiones, clics, visitas y coste por campaña.", tag: "Publicidad" },
];

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Herramientas</p>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Decide con números, no con intuición.</h1>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {tools.map((t, i) => (
          <Link key={t.href} href={t.href} className={`group relative flex flex-col rounded-[2rem] border p-8 transition hover:-translate-y-1 hover:shadow-lift ${i === 0 ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white"}`}>
            <div className="flex items-center justify-between">
              <div className={`grid h-12 w-12 place-items-center rounded-2xl ${i === 0 ? "bg-lime-400 text-ink" : "bg-neutral-100"}`}><t.icon className="h-5 w-5" /></div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${i === 0 ? "bg-white/10 text-lime-300" : "bg-neutral-100 text-neutral-600"}`}>{t.tag}</span>
            </div>
            <h2 className="mt-8 text-2xl font-semibold tracking-tight">{t.title}</h2>
            <p className={`mt-2 text-sm leading-relaxed ${i === 0 ? "text-neutral-400" : "text-neutral-600"}`}>{t.text}</p>
            <span className="mt-6 flex items-center gap-1 text-sm font-medium">Abrir <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
