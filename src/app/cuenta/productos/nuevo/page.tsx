"use client";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { PageTitle } from "@/components/DashboardShell";
import { ProductForm } from "@/components/ProductForm";
import { ButtonLink, EmptyState, PageLoader } from "@/components/ui";

export default function NewProduct() {
  const store = useAsync(() => api.getMyStore());
  if (store.loading) return <PageLoader />;
  if (!store.data) return <EmptyState title="Primero crea tu tienda" action={<ButtonLink href="/cuenta/tienda" variant="dark">Crear tienda</ButtonLink>} />;
  return (
    <div>
      <PageTitle title="Publicar producto" subtitle={`Se publicará en ${store.data.name}.`} />
      <ProductForm />
    </div>
  );
}
