"use client";
import { useParams } from "next/navigation";
import { BadgeCheck, Calendar, MapPin, Store as StoreIcon } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { date } from "@/lib/format";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { ButtonLink, EmptyState, PageLoader } from "@/components/ui";

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const store = useAsync(() => api.getStoreBySlug(slug), [slug]);
  const products = useAsync(async () => (store.data ? api.listProducts({ storeId: store.data.id }) : []), [store.data?.id]);

  if (store.loading) return <PageLoader />;
  const s = store.data;
  if (!s) return <div className="mx-auto max-w-xl px-4 py-20"><EmptyState icon={<StoreIcon className="h-5 w-5" />} title="Tienda no encontrada" action={<ButtonLink href="/explorar" variant="dark">Explorar</ButtonLink>} /></div>;
  const favs = (products.data ?? []).reduce((a, p) => a + p.favorites_count, 0);

  return (
    <div>
      <div className="relative overflow-hidden bg-ink">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -right-20 top-0 h-72 w-72 rounded-full bg-lime-400/20 blur-3xl" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-14 text-white sm:flex-row sm:items-end sm:px-6">
          <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-3xl bg-lime-400 text-3xl font-bold text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.avatar_url ? <img src={s.avatar_url} alt="" className="h-full w-full object-cover" /> : s.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight sm:text-4xl">{s.name} {s.verified && <BadgeCheck className="h-7 w-7 text-lime-400" />}</h1>
            <p className="mt-2 max-w-2xl text-neutral-400">{s.description}</p>
            <div className="mt-4 flex flex-wrap gap-5 text-sm text-neutral-400">
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{s.location || "—"}</span>
              <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" />Desde {date(s.created_at)}</span>
            </div>
          </div>
          <div className="flex gap-6 font-mono">
            <div><p className="text-2xl font-semibold">{products.data?.length ?? "–"}</p><p className="font-sans text-xs text-neutral-400">anuncios</p></div>
            <div><p className="text-2xl font-semibold">{favs}</p><p className="font-sans text-xs text-neutral-400">favoritos</p></div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {products.loading ? <ProductGridSkeleton /> : products.data!.length === 0 ? (
          <EmptyState title="Esta tienda aún no tiene anuncios activos" />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{products.data!.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </div>
    </div>
  );
}
