"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Heart, BadgeCheck, TrendingUp } from "lucide-react";
import type { Product } from "@/lib/types";
import { categoryLabel, conditionLabel } from "@/lib/constants";
import { money } from "@/lib/format";
import { api } from "@/lib/data";
import { useAuth } from "./AuthProvider";
import { ProductImage } from "./ProductArt";
import { AdLabel, cn, useToast } from "./ui";

const seen = new Set<string>();

export function ProductCard({ p, campaignId, showOpportunity, className }: { p: Product; campaignId?: string; showOpportunity?: boolean; className?: string }) {
  const { user, favorites, toggleFavorite } = useAuth();
  const toast = useToast();
  const ref = useRef<HTMLAnchorElement>(null);
  const fav = favorites.has(p.id);
  const upside = p.ref_resale_price ? ((p.ref_resale_price - p.price) / p.price) * 100 : null;

  // Impresión publicitaria real: solo cuando la tarjeta es visible, una vez por sesión.
  useEffect(() => {
    if (!campaignId || !ref.current) return;
    const el = ref.current;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !seen.has(campaignId)) {
        seen.add(campaignId);
        api.recordAdEvent(campaignId, "impression");
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [campaignId]);

  const href = `/producto/${p.id}${campaignId ? `?ad=${campaignId}` : ""}`;

  return (
    <Link
      ref={ref}
      href={href}
      onClick={() => campaignId && api.recordAdEvent(campaignId, "click")}
      className={cn("group relative flex flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-lift", campaignId && "ring-1 ring-lime-400/70", className)}
    >
      <div className="relative aspect-[4/3.4] overflow-hidden bg-neutral-100">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]">
          <ProductImage src={p.images[0]} id={p.id} category={p.category} alt={p.title} />
        </div>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {campaignId && <AdLabel />}
          {p.status === "sold" && <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase">Vendido</span>}
        </div>
        <button
          type="button"
          aria-label={fav ? "Quitar de favoritos" : "Añadir a favoritos"}
          onClick={async (e) => {
            e.preventDefault();
            if (!user) return toast("Inicia sesión para guardar favoritos", "error");
            await toggleFavorite(p.id);
          }}
          className={cn("absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition", fav ? "bg-lime-400 text-ink" : "bg-white/85 text-ink hover:bg-white")}
        >
          <Heart className={cn("h-4 w-4", fav && "fill-current")} />
        </button>
        {showOpportunity && upside != null && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-lime-300">
            <TrendingUp className="h-3.5 w-3.5" /> +{upside.toFixed(0)} % ref.
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
          <span>{categoryLabel(p.category)}</span>
          <span className="h-1 w-1 rounded-full bg-neutral-300" />
          <span>{conditionLabel(p.condition)}</span>
        </div>
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-ink">{p.title}</h3>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p className="font-mono text-lg font-semibold tracking-tight">{money(p.price)}</p>
          {p.store && (
            <span className="flex max-w-[55%] items-center gap-1 truncate text-xs text-neutral-500">
              {p.store.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-lime-600" />}
              <span className="truncate">{p.store.name}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border border-neutral-200 bg-white">
          <div className="aspect-[4/3.4] animate-pulse bg-neutral-100" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-neutral-100" />
            <div className="h-5 w-1/4 animate-pulse rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
