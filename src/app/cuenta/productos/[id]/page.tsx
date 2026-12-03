"use client";
import { useParams } from "next/navigation";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useAuth } from "@/components/AuthProvider";
import { PageTitle } from "@/components/DashboardShell";
import { ProductForm } from "@/components/ProductForm";
import { EmptyState, PageLoader } from "@/components/ui";

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const data = useAsync(async () => {
    const [p, priv] = await Promise.all([api.getProduct(id), api.getProductPrivate(id)]);
    return { p, priv };
  }, [id]);
  if (data.loading) return <PageLoader />;
  const p = data.data?.p;
  if (!p || (p.owner_id !== user?.id && user?.role !== "admin")) return <EmptyState title="No puedes editar este producto" />;
  return (
    <div>
      <PageTitle title="Editar anuncio" subtitle={p.title} />
      <ProductForm product={p} priv={data.data?.priv} />
    </div>
  );
}
