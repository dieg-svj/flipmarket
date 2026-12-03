import Link from "next/link";
import { Logo } from "./Logo";

const cols = [
  { title: "Plataforma", links: [["Explorar", "/explorar"], ["Oportunidades", "/oportunidades"], ["Vender", "/vender"], ["Planes", "/precios"]] },
  { title: "Herramientas", links: [["Calculadora de beneficios", "/herramientas/calculadora"], ["Analizador de productos", "/herramientas/analizador"], ["FLIP ADS", "/flip-ads"]] },
  { title: "Cuenta", links: [["Mi panel", "/cuenta"], ["Crear cuenta", "/auth/registro"], ["Iniciar sesión", "/auth/login"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-neutral-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">La plataforma inteligente para encontrar productos, calcular beneficios y hacer crecer tus ventas.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-sm font-semibold text-white">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([l, h]) => (
                <li key={h}><Link href={h} className="transition hover:text-lime-400">{l}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 text-xs sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} FLIPMARKET. Todos los derechos reservados.</p>
          <p>Los contenidos promocionados se identifican siempre como «Publicidad».</p>
        </div>
      </div>
    </footer>
  );
}
