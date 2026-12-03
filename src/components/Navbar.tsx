"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, User, LogOut, LayoutDashboard, ShieldCheck, Search } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/data";
import { cn, ButtonLink } from "./ui";

export const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/explorar", label: "Explorar" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/vender", label: "Vender" },
  { href: "/flip-ads", label: "FLIP ADS" },
  { href: "/herramientas", label: "Herramientas" },
];

export function Navbar() {
  const path = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f();
    window.addEventListener("scroll", f);
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => { setOpen(false); setMenu(false); }, [path]);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const initials = user?.full_name?.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "U";

  return (
    <header className={cn("sticky top-0 z-50 transition-all duration-300", scrolled ? "border-b border-neutral-200/70 bg-white/80 backdrop-blur-xl" : "bg-white")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cn("rounded-full px-3.5 py-2 text-sm transition", active(n.href) ? "bg-ink text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-ink")}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => router.push("/explorar?focus=1")} className="hidden h-10 w-10 place-items-center rounded-full text-neutral-600 hover:bg-neutral-100 sm:grid" aria-label="Buscar">
            <Search className="h-[18px] w-[18px]" />
          </button>
          {loading ? (
            <div className="h-10 w-28 animate-pulse rounded-full bg-neutral-100" />
          ) : user ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full border border-neutral-200 py-1 pl-1 pr-3 text-sm hover:border-ink" aria-label="Mi cuenta">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-semibold text-lime-400">{initials}</span>
                <span className="hidden max-w-[120px] truncate sm:block">Mi cuenta</span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 animate-fade-up overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-lift">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium">{user.full_name || user.email}</p>
                    <p className="truncate text-xs text-neutral-500">{user.email}</p>
                  </div>
                  <MenuLink href="/cuenta" icon={<LayoutDashboard className="h-4 w-4" />}>Panel</MenuLink>
                  <MenuLink href="/cuenta/configuracion" icon={<User className="h-4 w-4" />}>Configuración</MenuLink>
                  {user.role === "admin" && <MenuLink href="/admin" icon={<ShieldCheck className="h-4 w-4" />}>Administración</MenuLink>}
                  <button onClick={async () => { await api.signOut(); router.push("/"); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100">
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/auth/login" className="hidden rounded-full px-4 py-2 text-sm font-medium hover:bg-neutral-100 sm:block">Entrar</Link>
              <ButtonLink href="/auth/registro" size="sm">Crear cuenta</ButtonLink>
            </>
          )}
          <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-neutral-100 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menú">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="animate-fade-up border-t border-neutral-200 bg-white px-4 pb-6 pt-2 lg:hidden">
          {[...NAV, { href: user ? "/cuenta" : "/auth/login", label: "Mi cuenta" }].map((n) => (
            <Link key={n.href + n.label} href={n.href} className={cn("block rounded-2xl px-4 py-3 text-base", active(n.href) ? "bg-ink text-white" : "text-ink hover:bg-neutral-100")}>
              {n.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100">
      {icon}
      {children}
    </Link>
  );
}
