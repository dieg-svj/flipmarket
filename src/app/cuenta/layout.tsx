"use client";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";

const NAV: NavItem[] = [
  { href: "/cuenta", label: "Resumen", icon: "LayoutDashboard", exact: true },
  { href: "/cuenta/productos", label: "Mis productos", icon: "Package" },
  { href: "/cuenta/pedidos", label: "Pedidos", icon: "Boxes" },
  { href: "/cuenta/ventas", label: "Ofertas", icon: "Receipt" },
  { href: "/cuenta/favoritos", label: "Mis favoritos", icon: "Heart" },
  { href: "/cuenta/estadisticas", label: "Estadísticas", icon: "BarChart3" },
  { href: "/herramientas/calculadora", label: "Calculadora", icon: "Calculator" },
  { href: "/herramientas/analizador", label: "Analizador", icon: "Search" },
  { href: "/cuenta/promociones", label: "Mis promociones", icon: "Megaphone" },
  { href: "/cuenta/tienda", label: "Mi tienda", icon: "Store" },
  { href: "/cuenta/cobros", label: "Cobros", icon: "Wallet" },
  { href: "/cuenta/suscripcion", label: "Suscripción", icon: "CreditCard" },
  { href: "/cuenta/configuracion", label: "Configuración", icon: "Settings" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell nav={NAV} title="Mi cuenta">{children}</DashboardShell>;
}
