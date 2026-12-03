"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, ExternalLink } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { slugify } from "@/lib/format";
import { fieldErrors, storeSchema } from "@/lib/validation";
import { PageTitle } from "@/components/DashboardShell";
import { useAuth } from "@/components/AuthProvider";
import { Button, ButtonLink, Card, Field, Input, Notice, PageLoader, Textarea, useToast } from "@/components/ui";

export default function MyStorePage() {
  return <Suspense fallback={<PageLoader />}><MyStore /></Suspense>;
}

function MyStore() {
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const { refresh } = useAuth();
  const store = useAsync(() => api.getMyStore());
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ name: "", slug: "", description: "", location: "", avatar_url: null as string | null });
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (store.data) { setF({ name: store.data.name, slug: store.data.slug, description: store.data.description, location: store.data.location, avatar_url: store.data.avatar_url }); setSlugTouched(true); }
  }, [store.data]);

  if (store.loading) return <PageLoader />;
  const isNew = !store.data;

  return (
    <div>
      <PageTitle title={isNew ? "Crea tu tienda" : "Mi tienda"} subtitle="Tu perfil público como vendedor." action={!isNew ? <ButtonLink href={`/tienda/${store.data!.slug}`} variant="outline">Ver tienda pública <ExternalLink className="h-4 w-4" /></ButtonLink> : null} />
      {sp.get("nuevo") && isNew && <Notice className="mb-6" title="¡Bienvenido a FLIPMARKET!">Configura tu tienda para empezar a publicar productos.</Notice>}
      <form noValidate onSubmit={async (e) => {
        e.preventDefault();
        const parsed = storeSchema.safeParse(f);
        if (!parsed.success) return setErrors(fieldErrors(parsed.error));
        setErrors({}); setBusy(true);
        try {
          const s = await api.saveMyStore(parsed.data);
          await refresh();
          toast(isNew ? "Tienda creada" : "Tienda actualizada");
          if (isNew) router.push("/cuenta/productos/nuevo"); else store.setData(s);
        } catch (err) { toast((err as Error).message, "error"); } finally { setBusy(false); }
      }}>
        <Card className="grid gap-6 p-6 md:grid-cols-[160px_1fr]">
          <div>
            <button type="button" onClick={() => fileRef.current?.click()} className="group relative grid h-36 w-36 place-items-center overflow-hidden rounded-3xl bg-ink text-3xl font-bold text-lime-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.avatar_url ? <img src={f.avatar_url} alt="" className="h-full w-full object-cover" /> : (f.name || "TU").slice(0, 2).toUpperCase()}
              <span className="absolute inset-0 grid place-items-center bg-ink/60 opacity-0 transition group-hover:opacity-100"><Camera className="h-6 w-6 text-white" /></span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 5 * 1024 * 1024) return toast("Máximo 5 MB", "error");
              try { setF({ ...f, avatar_url: await api.uploadImage(file, "stores") }); } catch (err) { toast((err as Error).message, "error"); }
            }} />
            <p className="mt-2 text-xs text-neutral-500">Foto o logo</p>
          </div>
          <div className="space-y-4">
            <Field label="Nombre de la tienda" error={errors.name}><Input value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value) })} /></Field>
            <Field label="URL de tu tienda" error={errors.slug} hint={`flipmarket/tienda/${f.slug || "tu-tienda"}`}><Input value={f.slug} onChange={(e) => { setSlugTouched(true); setF({ ...f, slug: e.target.value.toLowerCase() }); }} /></Field>
            <Field label="Descripción" error={errors.description}><Textarea value={f.description} maxLength={600} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="¿Qué vendes? ¿Qué te diferencia?" /></Field>
            <Field label="Ubicación" error={errors.location}><Input value={f.location} maxLength={60} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
            <Button type="submit" variant="dark" loading={busy}>{isNew ? "Crear tienda" : "Guardar cambios"}</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
