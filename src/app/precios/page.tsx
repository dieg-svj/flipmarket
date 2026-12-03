"use client";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PLANS } from "@/lib/constants";
import { useAuth } from "@/components/AuthProvider";
import { Button, cn } from "@/components/ui";

export default function PricingPage() {
  const { user } = useAuth();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Planes</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Un plan para cada etapa</h1>
        <p className="mt-3 text-neutral-600">Sin permanencia. Cambia de plan o cancela cuando quieras desde tu panel.</p>
      </div>
      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p) => {
          const current = user?.plan === p.id;
          return (
            <div key={p.id} className={cn("relative flex flex-col rounded-[2rem] border p-8", p.highlight ? "border-ink bg-ink text-white shadow-lift" : "border-neutral-200 bg-white")}>
              {p.highlight && <span className="absolute -top-3 left-8 rounded-full bg-lime-400 px-3 py-1 text-xs font-semibold text-ink">Más popular</span>}
              <h2 className="text-xl font-semibold">{p.name}</h2>
              <p className={cn("mt-1 text-sm", p.highlight ? "text-neutral-400" : "text-neutral-500")}>{p.tagline}</p>
              <p className="mt-6 font-mono text-5xl font-semibold tracking-tight">{p.priceMonthly ? p.priceMonthly.toFixed(2).replace(".", ",") : "0"}<span className="text-2xl"> €</span></p>
              <p className={cn("text-sm", p.highlight ? "text-neutral-400" : "text-neutral-500")}>al mes, IVA incluido</p>
              <ul className="mt-8 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5"><Check className={cn("h-4 w-4 shrink-0", p.highlight ? "text-lime-400" : "text-lime-600")} />{f}</li>
                ))}
              </ul>
              <Button
                className="mt-8 w-full"
                variant={p.highlight ? "primary" : "dark"}
                disabled={current}
                onClick={() => router.push(user ? `/cuenta/suscripcion?plan=${p.id}` : `/auth/registro?plan=${p.id}`)}
              >
                {current ? "Tu plan actual" : p.id === "free" ? "Empezar gratis" : `Elegir ${p.name}`}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
