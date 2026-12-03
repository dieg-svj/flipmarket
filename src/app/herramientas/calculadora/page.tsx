"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProfitCalculator } from "@/components/ProfitCalculator";
import { PageLoader } from "@/components/ui";

export default function CalculatorPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Herramienta gratuita</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Calculadora de beneficios</h1>
      <p className="mb-8 mt-2 max-w-2xl text-neutral-500">Calcula al instante cuánto ganas con cada producto. Todo se calcula en tu navegador; no guardamos estos datos.</p>
      <Suspense fallback={<PageLoader />}><WithParams /></Suspense>
    </div>
  );
}

function WithParams() {
  const sp = useSearchParams();
  const buy = Number(sp.get("compra")) || undefined;
  const sell = Number(sp.get("venta")) || undefined;
  return <ProfitCalculator initial={buy || sell ? { buyPrice: buy, sellPrice: sell } : undefined} />;
}
