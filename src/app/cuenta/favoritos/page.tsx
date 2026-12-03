"use client";
import { Heart } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { PageTitle } from "@/components/DashboardShell";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function FavoritesPage() {
  const { favorites } = useAuth();
  const list = useAsync(() => api.listFavorites(), [favorites.size]);
  return (
    <div>
      <PageTitle title="Mis favoritos" subtitle="Productos que has guardado." />
      {list.loading ? <ProductGridSkeleton n={6} /> : list.data!.length === 0 ? (
        <EmptyState icon={<Heart className="h-5 w-5" />} title="Aún no tienes favoritos" text="Pulsa el corazón en cualquier producto para guardarlo." action={<ButtonLink href="/explorar" variant="dark">Explorar</ButtonLink>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{list.data!.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
