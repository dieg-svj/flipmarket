"use client";
import { useState } from "react";
import { FlaskConical, X } from "lucide-react";
import { isDemoMode } from "@/lib/config";
import { resetDemoData } from "@/lib/data/demo";

/** Aviso permanente cuando la app funciona sin backend real. */
export function DemoBanner() {
  const [hidden, setHidden] = useState(false);
  if (!isDemoMode || hidden) return null;
  return (
    <div className="relative z-[51] bg-ink text-xs text-neutral-300">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-lime-400" />
        <p className="flex-1">
          <b className="text-white">Modo demo.</b> Supabase y Stripe están pendientes de configuración: los datos son de ejemplo y se guardan solo en tu navegador. No se realiza ningún cobro.
          <span className="hidden md:inline"> Prueba con <code className="text-lime-300">vendedor@flipmarket.demo</code> / <code className="text-lime-300">demo1234</code>.</span>
        </p>
        <button onClick={() => { if (confirm("¿Restablecer todos los datos de demostración?")) { resetDemoData(); location.reload(); } }} className="hidden shrink-0 underline-offset-2 hover:text-white hover:underline sm:block">
          Restablecer demo
        </button>
        <button onClick={() => setHidden(true)} aria-label="Ocultar aviso" className="shrink-0 hover:text-white"><X className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}
