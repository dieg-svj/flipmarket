"use client";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";

const NAV: NavItem[] = [
  { href: "/admin", label: "Estadísticas", icon: "BarChart3", exact: true },
  { href: "/admin/usuarios", label: "Usuarios", icon: "Users" },
  { href: "/admin/moderacion", label: "Moderación", icon: "ShieldCheck" },
  { href: "/admin/productos", label: "Productos", icon: "Package" },
  { href: "/admin/vendedores", label: "Vendedores", icon: "Store" },
  { href: "/admin/anuncios", label: "Anuncios promocionados", icon: "Megaphone" },
  { href: "/admin/suscripciones", label: "Suscripciones", icon: "Crown" },
  { href: "/admin/pagos", label: "Pagos", icon: "Wallet" },
  { href: "/admin/reportes", label: "Reportes", icon: "Flag" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell nav={NAV} title="Administración" requireAdmin>{children}</DashboardShell>;
}
