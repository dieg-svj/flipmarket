"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";
import { Icon } from "./Icon";
import { PageLoader, cn } from "./ui";

export interface NavItem { href: string; label: string; icon: string; exact?: boolean }

export function DashboardShell({ nav, title, requireAdmin, children }: { nav: NavItem[]; title: string; requireAdmin?: boolean; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/auth/login?next=${encodeURIComponent(path)}`);
    else if (requireAdmin && user.role !== "admin") router.replace("/cuenta");
  }, [user, loading, requireAdmin, router, path]);

  if (loading || !user || (requireAdmin && user.role !== "admin")) return <PageLoader />;

  const isActive = (n: NavItem) => (n.exact ? path === n.href : path === n.href || path.startsWith(n.href + "/"));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="min-w-0">
          <p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-[.18em] text-neutral-400 lg:block">{title}</p>
          <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={cn("flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm transition", isActive(n) ? "bg-ink text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-ink")}>
                <Icon name={n.icon} className={cn("h-4 w-4", isActive(n) && "text-lime-400")} />
                {n.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    active: ["Activo", "bg-lime-400 text-ink"],
    paused: ["Pausado", "bg-neutral-200 text-neutral-700"],
    sold: ["Vendido", "bg-ink text-white"],
    pending_review: ["En revisión", "bg-amber-100 text-amber-800"],
    removed: ["Retirado", "bg-red-100 text-red-700"],
    pending_payment: ["Pendiente de pago", "bg-amber-100 text-amber-800"],
    ended: ["Finalizada", "bg-neutral-200 text-neutral-700"],
    cancelled: ["Cancelada", "bg-neutral-100 text-neutral-500"],
    rejected: ["Rechazada", "bg-red-100 text-red-700"],
    open: ["Abierta", "bg-amber-100 text-amber-800"],
    accepted: ["Aceptada", "bg-lime-400 text-ink"],
    completed: ["Completada", "bg-ink text-white"],
    resolved: ["Resuelto", "bg-lime-400 text-ink"],
    dismissed: ["Descartado", "bg-neutral-100 text-neutral-500"],
    paid: ["Pagado", "bg-lime-400 text-ink"],
    shipped: ["Enviado", "bg-ink text-white"],
    delivered: ["Entregado", "bg-neutral-200 text-neutral-700"],
    refund_pending: ["Reembolsando", "bg-amber-100 text-amber-800"],
    failed: ["Fallido", "bg-red-100 text-red-700"],
    refunded: ["Reembolsado", "bg-neutral-200 text-neutral-700"],
    demo: ["Demo · sin cobro", "bg-neutral-100 text-neutral-600 ring-1 ring-dashed ring-neutral-300"],
  };
  const [l, c] = map[status] ?? [status, "bg-neutral-100"];
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", c)}>{l}</span>;
}
