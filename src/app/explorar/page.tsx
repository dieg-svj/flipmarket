"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { CATEGORIES, CONDITIONS } from "@/lib/constants";
import type { CategoryId, Condition, ProductFilters } from "@/lib/types";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { Button, EmptyState, Input, Select, cn } from "@/components/ui";

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10"><ProductGridSkeleton /></div>}>
      <Explore />
    </Suspense>
  );
}

function Explore() {
  const sp = useSearchParams();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [showFilters, setShowFilters] = useState(false);

  const filters: ProductFilters = useMemo(() => ({
    q: sp.get("q") ?? "",
    category: (sp.get("categoria") ?? "") as CategoryId | "",
    condition: (sp.get("estado") ?? "") as Condition | "",
    minPrice: sp.get("min") ? Number(sp.get("min")) : undefined,
    maxPrice: sp.get("max") ? Number(sp.get("max")) : undefined,
    sort: (sp.get("orden") ?? "recent") as ProductFilters["sort"],
  }), [sp]);

  useEffect(() => { if (sp.get("focus")) inputRef.current?.focus(); }, [sp]);

  const set = (patch: Record<string, string | undefined>) => {
    const n = new URLSearchParams(sp.toString());
    n.delete("focus");
    for (const [k, v] of Object.entries(patch)) v ? n.set(k, v) : n.delete(k);
    router.replace(`/explorar?${n.toString()}`, { scroll: false });
  };

  const key = sp.toString();
  const products = useAsync(() => api.listProducts(filters), [key]);
  const ads = useAsync(() => api.listActiveAds("category_priority", filters.category || undefined), [filters.category]);
  const badges = useAsync(() => api.listActiveAds("promoted_badge"), []);

  // Los patrocinados van primero y se excluyen del listado orgánico para no duplicar.
  const sponsored = (ads.data ?? []).filter((c) => !filters.q || c.product.title.toLowerCase().includes(filters.q.toLowerCase())).slice(0, 2);
  const sponsoredIds = new Set(sponsored.map((s) => s.product.id));
  const badgeMap = new Map((badges.data ?? []).map((c) => [c.product.id, c.id]));
  const organic = (products.data ?? []).filter((p) => !sponsoredIds.has(p.id));
  const activeCount = [filters.category, filters.condition, filters.minPrice, filters.maxPrice].filter((x) => x !== "" && x != null).length;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Explorar</h1>
        <p className="mt-1 text-neutral-500">Descubre productos de vendedores de toda la comunidad.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() || undefined }); }} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar productos, modelos, marcas…" className="h-12 rounded-full pl-11" aria-label="Buscar" />
        </div>
        <Button type="submit" variant="dark" className="h-12">Buscar</Button>
        <Button type="button" variant="outline" className="h-12 lg:hidden" onClick={() => setShowFilters((s) => !s)} aria-label="Filtros">
          <SlidersHorizontal className="h-4 w-4" />{activeCount > 0 && <span className="rounded-full bg-lime-400 px-1.5 text-xs">{activeCount}</span>}
        </Button>
      </form>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!filters.category} onClick={() => set({ categoria: undefined })}>Todo</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} active={filters.category === c.id} onClick={() => set({ categoria: c.id })}>
            <Icon name={c.icon} className="h-3.5 w-3.5" /> {c.label}
          </Chip>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={cn("space-y-5 lg:block", showFilters ? "block" : "hidden")}>
          <div>
            <p className="mb-2 text-sm font-semibold">Ordenar por</p>
            <Select value={filters.sort} onChange={(e) => set({ orden: e.target.value })} aria-label="Ordenar">
              <option value="recent">Más recientes</option>
              <option value="popular">Popularidad</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
              <option value="opportunity">Potencial de reventa</option>
            </Select>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Estado</p>
            <div className="flex flex-wrap gap-2">
              <Chip small active={!filters.condition} onClick={() => set({ estado: undefined })}>Cualquiera</Chip>
              {CONDITIONS.map((c) => <Chip small key={c.id} active={filters.condition === c.id} onClick={() => set({ estado: c.id })}>{c.label}</Chip>)}
            </div>
          </div>
          <PriceFilter min={filters.minPrice} max={filters.maxPrice} onApply={(min, max) => set({ min, max })} />
          {activeCount > 0 && (
            <button onClick={() => set({ categoria: undefined, estado: undefined, min: undefined, max: undefined })} className="flex items-center gap-1 text-sm text-neutral-500 hover:text-ink">
              <X className="h-3.5 w-3.5" /> Limpiar filtros
            </button>
          )}
        </aside>

        <div>
          <p className="mb-4 text-sm text-neutral-500">{products.loading ? "Buscando…" : `${organic.length + sponsored.length} resultados`}</p>
          {products.loading ? <ProductGridSkeleton n={9} /> : organic.length + sponsored.length === 0 ? (
            <EmptyState icon={<Search className="h-5 w-5" />} title="Sin resultados" text="Prueba con otra búsqueda o quita algún filtro." />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {sponsored.map((c) => <ProductCard key={c.id} p={c.product} campaignId={c.id} />)}
              {organic.map((p) => <ProductCard key={p.id} p={p} campaignId={badgeMap.get(p.id)} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children, small }: { active: boolean; onClick: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border transition", small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm", active ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400")}>
      {children}
    </button>
  );
}

function PriceFilter({ min, max, onApply }: { min?: number; max?: number; onApply: (min?: string, max?: string) => void }) {
  const [a, setA] = useState(min?.toString() ?? "");
  const [b, setB] = useState(max?.toString() ?? "");
  useEffect(() => { setA(min?.toString() ?? ""); setB(max?.toString() ?? ""); }, [min, max]);
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Precio (€)</p>
      <div className="flex gap-2">
        <Input type="number" min={0} placeholder="Mín." value={a} onChange={(e) => setA(e.target.value)} aria-label="Precio mínimo" />
        <Input type="number" min={0} placeholder="Máx." value={b} onChange={(e) => setB(e.target.value)} aria-label="Precio máximo" />
      </div>
      <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => onApply(a || undefined, b || undefined)}>Aplicar precio</Button>
    </div>
  );
}
