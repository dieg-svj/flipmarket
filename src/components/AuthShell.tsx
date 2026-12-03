import { LogoMark } from "./Logo";
import { TrendingUp } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
      <div className="relative hidden overflow-hidden rounded-[2.5rem] bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-lime-400/30 blur-3xl" />
        <LogoMark className="relative h-12 w-12 [&>rect]:fill-lime-400 [&>path]:stroke-ink [&>circle]:fill-ink" />
        <div className="relative">
          <TrendingUp className="h-8 w-8 text-lime-400" />
          <p className="mt-4 text-4xl font-semibold leading-tight tracking-tight">Compra mejor.<br />Vende más.<br /><span className="text-lime-400">Descubre oportunidades.</span></p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md self-center">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-neutral-500">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
