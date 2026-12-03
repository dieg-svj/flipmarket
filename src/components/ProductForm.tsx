"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Lock } from "lucide-react";
import { api } from "@/lib/data";
import { CATEGORIES, CONDITIONS } from "@/lib/constants";
import { fieldErrors, productSchema } from "@/lib/validation";
import { calcProfit } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import type { Product, ProductPrivate } from "@/lib/types";
import { Button, Card, Field, Input, Notice, Select, Textarea, cn, useToast } from "./ui";

const MAX_MB = 5;

export function ProductForm({ product, priv }: { product?: Product; priv?: ProductPrivate | null }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    title: product?.title ?? "",
    description: product?.description ?? "",
    price: product?.price?.toString() ?? "",
    category: product?.category ?? "tecnologia",
    condition: product?.condition ?? "buen_estado",
    stock: product?.stock?.toString() ?? "1",
    location: product?.location ?? "",
    shipping_available: product?.shipping_available ?? true,
    ref_resale_price: product?.ref_resale_price?.toString() ?? "",
    ref_source: product?.ref_source ?? "",
    purchase_cost: priv?.purchase_cost?.toString() ?? "",
    notes: priv?.notes ?? "",
    status: (product?.status === "paused" ? "paused" : "active") as "active" | "paused",
    images: product?.images ?? [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const locked = product?.status === "removed" || product?.status === "pending_review" || product?.status === "sold";

  const cost = Number(f.purchase_cost) || 0;
  const price = Number(f.price) || 0;
  const preview = cost > 0 && price > 0 ? calcProfit({ buyPrice: cost, sellPrice: price, shipping: 0, feePct: 0, feeFixed: 0, otherCosts: 0 }) : null;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, 6 - f.images.length)) {
        if (!file.type.startsWith("image/")) { toast("Solo se permiten imágenes", "error"); continue; }
        if (file.size > MAX_MB * 1024 * 1024) { toast(`Máximo ${MAX_MB} MB por imagen`, "error"); continue; }
        urls.push(await api.uploadImage(file, "products"));
      }
      setF((s) => ({ ...s, images: [...s.images, ...urls] }));
    } catch (e) { toast((e as Error).message, "error"); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = productSchema.safeParse({ ...f, ref_source: f.ref_source || null });
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); toast("Revisa los campos marcados", "error"); return; }
    setErrors({});
    setBusy(true);
    try {
      const data = { ...parsed.data, ref_source: parsed.data.ref_resale_price == null ? null : parsed.data.ref_source };
      const saved = product ? await api.updateProduct(product.id, locked ? { ...data, status: undefined } : data) : await api.createProduct(data);
      toast(product ? "Anuncio actualizado" : "Producto publicado");
      router.push(product ? "/cuenta/productos" : `/producto/${saved.id}`);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Fotografías</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {f.images.map((src, i) => (
              <div key={i} className="group relative aspect-square overflow-hidden rounded-2xl bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-lime-400">Portada</span>}
                <button type="button" onClick={() => setF({ ...f, images: f.images.filter((_, k) => k !== i) })} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 opacity-0 transition group-hover:opacity-100" aria-label="Eliminar imagen"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {f.images.length < 6 && (
              <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-neutral-300 text-neutral-500 transition hover:border-ink hover:text-ink" disabled={uploading}>
                <span className="flex flex-col items-center gap-1 text-xs"><ImagePlus className="h-6 w-6" />{uploading ? "Subiendo…" : "Añadir"}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          <p className="mt-2 text-xs text-neutral-500">Hasta 6 imágenes, máx. {MAX_MB} MB cada una. Sin fotos se mostrará una ilustración de la categoría.</p>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Detalles</h2>
          <Field label="Título" error={errors.title}><Input value={f.title} onChange={set("title")} maxLength={120} placeholder="Ej.: Auriculares inalámbricos con cancelación de ruido" /></Field>
          <Field label="Descripción" error={errors.description}><Textarea value={f.description} onChange={set("description")} maxLength={4000} placeholder="Estado, accesorios incluidos, detalles importantes…" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Categoría" error={errors.category}><Select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select></Field>
            <Field label="Estado del producto" error={errors.condition}><Select value={f.condition} onChange={set("condition")}>{CONDITIONS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select></Field>
            <Field label="Precio (€)" error={errors.price}><Input type="number" step="0.01" min="0" value={f.price} onChange={set("price")} /></Field>
            <Field label="Stock" error={errors.stock}><Input type="number" min="0" step="1" value={f.stock} onChange={set("stock")} /></Field>
            <Field label="Ubicación" error={errors.location}><Input value={f.location} onChange={set("location")} placeholder="Ciudad" /></Field>
            <label className="flex items-center gap-2.5 self-end rounded-2xl border border-neutral-200 px-4 py-3 text-sm">
              <input type="checkbox" checked={f.shipping_available} onChange={(e) => setF({ ...f, shipping_available: e.target.checked })} className="h-4 w-4 accent-ink" /> Hago envíos
            </label>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Publicación</h2>
          {locked ? (
            <Notice tone="warn">Este anuncio está {product?.status === "sold" ? "vendido" : product?.status === "removed" ? "retirado por moderación" : "en revisión"}; no puedes cambiar su estado.</Notice>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {(["active", "paused"] as const).map((s) => (
                <button key={s} type="button" onClick={() => setF({ ...f, status: s })} className={cn("rounded-2xl border px-4 py-3 text-sm font-medium", f.status === s ? "border-ink bg-ink text-white" : "border-neutral-200")}>{s === "active" ? "Activo" : "Pausado"}</button>
              ))}
            </div>
          )}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>{product ? "Guardar cambios" : "Publicar producto"}</Button>
        </Card>

        <Card className="space-y-4 p-6">
          <div>
            <h2 className="font-semibold">Precio de referencia (opcional)</h2>
            <p className="text-xs text-neutral-500">Aparecerá en Oportunidades. Indica siempre la fuente; no inventes datos.</p>
          </div>
          <Field label="Precio de referencia de reventa (€)" error={errors.ref_resale_price}><Input type="number" step="0.01" min="0" value={f.ref_resale_price} onChange={set("ref_resale_price")} /></Field>
          <Field label="Fuente" error={errors.ref_source}><Input value={f.ref_source} onChange={set("ref_source")} maxLength={200} placeholder="Ej.: media de 5 ventas cerradas en otra plataforma, nov. 2026" /></Field>
        </Card>

        <Card className="space-y-4 p-6">
          <div className="flex items-center gap-2"><Lock className="h-4 w-4" /><h2 className="font-semibold">Datos privados</h2></div>
          <p className="-mt-2 text-xs text-neutral-500">Solo tú los ves. Sirven para calcular tu beneficio.</p>
          <Field label="Coste de compra (€)" error={errors.purchase_cost}><Input type="number" step="0.01" min="0" value={f.purchase_cost} onChange={set("purchase_cost")} /></Field>
          <Field label="Notas"><Textarea value={f.notes} onChange={set("notes")} className="min-h-[70px]" maxLength={1000} /></Field>
          {preview && (
            <div className="rounded-2xl bg-ink p-4 text-sm text-white">
              Beneficio bruto a este precio: <b className="font-mono text-lime-400">{money(preview.netProfit)}</b> · ROI <b className="font-mono">{pct(preview.roiPct, 0)}</b>
            </div>
          )}
        </Card>
      </div>
    </form>
  );
}
