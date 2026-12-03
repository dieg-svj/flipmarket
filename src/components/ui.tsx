"use client";
import clsx from "clsx";
import Link from "next/link";
import { Loader2, X, AlertTriangle, Info, Plug } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, forwardRef } from "react";

export const cn = clsx;

type BtnVariant = "primary" | "dark" | "outline" | "ghost" | "danger" | "lime-outline";
const btnBase = "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:ring-offset-2 active:scale-[.98] whitespace-nowrap";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-lime-400 text-ink hover:bg-lime-300 shadow-[0_0_0_1px_rgba(10,10,10,.06)] hover:shadow-[0_8px_24px_-8px_rgba(198,244,50,.9)]",
  dark: "bg-ink text-white hover:bg-ink-700",
  outline: "border border-neutral-200 bg-white text-ink hover:border-ink",
  ghost: "text-ink hover:bg-neutral-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  "lime-outline": "border border-lime-400/60 text-lime-300 hover:bg-lime-400 hover:text-ink",
};
const btnSizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm", lg: "h-[52px] px-7 text-base" };

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: keyof typeof btnSizes;
  loading?: boolean;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = "primary", size = "md", loading, className, children, ...p }, ref) {
  return (
    <button ref={ref} className={cn(btnBase, btnVariants[variant], btnSizes[size], className)} disabled={loading || p.disabled} {...p}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant = "primary", size = "md", className, children }: { href: string; variant?: BtnVariant; size?: keyof typeof btnSizes; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn(btnBase, btnVariants[variant], btnSizes[size], className)}>
      {children}
    </Link>
  );
}

export function Card({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-3xl border border-neutral-200/80 bg-white shadow-card", className)} {...p}>
      {children}
    </div>
  );
}

export function Badge({ children, className, tone = "neutral" }: { children: ReactNode; className?: string; tone?: "neutral" | "lime" | "dark" | "red" | "amber" | "outline" }) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-700",
    lime: "bg-lime-400 text-ink",
    dark: "bg-ink text-white",
    red: "bg-red-50 text-red-700 ring-1 ring-red-200",
    amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    outline: "ring-1 ring-neutral-200 text-neutral-600 bg-white",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

/** Etiqueta obligatoria para todo contenido de pago (FLIP ADS). */
export function AdLabel({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md bg-ink/85 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-lime-300 backdrop-blur", className)} title="Contenido promocionado pagado por el vendedor">
      Publicidad
    </span>
  );
}

const fieldCls = "w-full rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-base sm:text-sm text-ink placeholder:text-neutral-400 transition focus:border-ink focus:outline-none focus:ring-4 focus:ring-lime-400/30 disabled:bg-neutral-50";
export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(fieldCls, className)} {...p} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(fieldCls, "min-h-[110px]", className)} {...p} />;
});
export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <select ref={ref} className={cn(fieldCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%230A0A0A%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_1rem_center] bg-no-repeat pr-10", className)} {...p}>
      {children}
    </select>
  );
});

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-neutral-500">{hint}</span> : null}
    </label>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-neutral-400", className)} />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner className="h-7 w-7" />
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/60 px-6 py-14 text-center">
      {icon && <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-card">{icon}</div>}
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-neutral-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "info", title, children, className }: { tone?: "info" | "warn" | "pending"; title?: string; children: ReactNode; className?: string }) {
  const map = {
    info: { cls: "border-neutral-200 bg-neutral-50 text-neutral-700", Icon: Info },
    warn: { cls: "border-amber-200 bg-amber-50 text-amber-900", Icon: AlertTriangle },
    pending: { cls: "border-dashed border-neutral-300 bg-white text-neutral-700", Icon: Plug },
  }[tone];
  return (
    <div className={cn("flex gap-3 rounded-2xl border p-4 text-sm", map.cls, className)}>
      <map.Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5" : ""}>{children}</div>
      </div>
    </div>
  );
}

export function PendingConfig({ service, envVars, children }: { service: string; envVars: string[]; children?: ReactNode }) {
  return (
    <Notice tone="pending" title={`${service} · pendiente de configuración`}>
      {children}
      <p className="mt-1 text-xs text-neutral-500">
        Variables necesarias: {envVars.map((v) => <code key={v} className="mr-1 inline-block break-all rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px]">{v}</code>)}
      </p>
    </Notice>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("w-full animate-fade-up rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl", wide ? "max-w-2xl" : "max-w-md")} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-neutral-100" aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Toasts
type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[70] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
        {items.map((t) => (
          <div key={t.id} className={cn("pointer-events-auto animate-fade-up rounded-2xl px-4 py-3 text-sm font-medium shadow-lift", t.tone === "ok" ? "bg-ink text-white" : "bg-red-600 text-white")}>
            {t.tone === "ok" && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-lime-400" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function SectionHeader({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">{eyebrow}</p>}
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function StatTile({ label, value, sub, icon, accent }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; accent?: boolean }) {
  return (
    <div className={cn("rounded-3xl border p-5", accent ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white")}>
      <div className="flex items-center justify-between">
        <p className={cn("text-sm", accent ? "text-neutral-400" : "text-neutral-500")}>{label}</p>
        {icon && <span className={accent ? "text-lime-400" : "text-neutral-400"}>{icon}</span>}
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && <p className={cn("mt-1 text-xs", accent ? "text-neutral-400" : "text-neutral-500")}>{sub}</p>}
    </div>
  );
}
