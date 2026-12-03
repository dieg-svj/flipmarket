"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { BadgeCheck, Calculator, Eye, Flag, Heart, MapPin, MessageCircle, ShoppingBag, Truck, Package, Info, CreditCard, ShieldCheck } from "lucide-react";
import { api } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { categoryLabel, conditionLabel, REPORT_REASONS } from "@/lib/constants";
import { money, timeAgo } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";
import { buyProduct } from "@/lib/billing";
import { isDemoMode } from "@/lib/config";
import { ProductImage } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { AdLabel, Badge, Button, ButtonLink, Field, Input, Modal, Notice, PageLoader, EmptyState, Select, Textarea, cn, useToast } from "@/components/ui";

export default function ProductPage() {
  return <Suspense fallback={<PageLoader />}><ProductView /></Suspense>;
}

function ProductView() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const adId = sp.get("ad");
  const { user, favorites, toggleFavorite } = useAuth();
  const toast = useToast();
  const { data: p, loading, reload } = useAsync(() => api.getProduct(id), [id]);
  const related = useAsync(async () => (p ? (await api.listProducts({ category: p.category, limit: 5 })).filter((x) => x.id !== p.id).slice(0, 4) : []), [p?.id]);
  const [img, setImg] = useState(0);
  const [modal, setModal] = useState<"question" | "purchase" | "report" | null>(null);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.recordView(id);
    if (adId) api.recordAdEvent(adId, "visit");
  }, [id, adId]);

  if (loading) return <PageLoader />;
  if (!p) return <div className="mx-auto max-w-xl px-4 py-20"><EmptyState icon={<Package className="h-5 w-5" />} title="Producto no disponible" text="Puede que se haya vendido o retirado." action={<ButtonLink href="/explorar" variant="dark">Volver a explorar</ButtonLink>} /></div>;

  const isOwner = user?.id === p.owner_id;
  const fav = favorites.has(p.id);
  const upside = p.ref_resale_price ? p.ref_resale_price - p.price : null;
  const imgs = p.images.length ? p.images : [""];

  const needLogin = () => { toast("Inicia sesión para continuar", "error"); };
  const canPayByCard = !isDemoMode && !!p.store?.card_payments && p.status === "active" && p.stock > 0 && Math.round(p.price * 100) >= 50;
  async function buyNow() {
    if (!user) return needLogin();
    setBuying(true);
    const r = await buyProduct(p!.id);
    if (r.kind === "redirect") { location.href = r.url; return; }
    toast(r.kind === "demo" ? "No disponible en modo demo." : r.message, "error");
    setBuying(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-6 text-sm text-neutral-500">
        <Link href="/explorar" className="hover:text-ink">Explorar</Link> / <Link href={`/explorar?categoria=${p.category}`} className="hover:text-ink">{categoryLabel(p.category)}</Link>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-neutral-100">
            <ProductImage src={imgs[img] || undefined} id={p.id} category={p.category} alt={p.title} iconSize={140} />
            {adId && <AdLabel className="absolute left-4 top-4" />}
            {p.is_demo && <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium">Producto de demostración</span>}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {p.images.map((src, i) => (
                <button key={i} onClick={() => setImg(i)} className={cn("h-20 w-20 overflow-hidden rounded-2xl border-2", i === img ? "border-ink" : "border-transparent")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{categoryLabel(p.category)}</Badge>
            <Badge tone="outline">{conditionLabel(p.condition)}</Badge>
            {p.status === "sold" && <Badge tone="dark">Vendido</Badge>}
            {p.status === "paused" && <Badge tone="amber">Pausado</Badge>}
            {p.status === "pending_review" && <Badge tone="amber">En revisión</Badge>}
          </div>
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{p.title}</h1>
          <p className="mt-4 font-mono text-4xl font-semibold tracking-tight">{money(p.price)}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-neutral-500">
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{p.location || "—"}</span>
            {p.shipping_available && <span className="flex items-center gap-1"><Truck className="h-4 w-4" />Envío disponible</span>}
            <span className="flex items-center gap-1"><Eye className="h-4 w-4" />{p.views_count} visitas</span>
            <span className="flex items-center gap-1"><Heart className="h-4 w-4" />{p.favorites_count}</span>
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {isOwner ? (
              <ButtonLink href={`/cuenta/productos/${p.id}`} variant="dark" size="lg">Editar anuncio</ButtonLink>
            ) : p.status === "active" ? (
              <>
                {canPayByCard ? (
                  <>
                    <Button size="lg" variant="dark" loading={buying} onClick={buyNow}><CreditCard className="h-4 w-4" /> Comprar ahora</Button>
                    <Button size="lg" variant="outline" onClick={() => (user ? setModal("purchase") : needLogin())}><ShoppingBag className="h-4 w-4" /> Hacer oferta</Button>
                  </>
                ) : (
                  <Button size="lg" variant="dark" onClick={() => (user ? setModal("purchase") : needLogin())}><ShoppingBag className="h-4 w-4" /> Solicitar compra</Button>
                )}
                <Button size="lg" variant="outline" onClick={() => (user ? setModal("question") : needLogin())}><MessageCircle className="h-4 w-4" /> Consultar</Button>
              </>
            ) : null}
            <Button size="lg" variant={fav ? "primary" : "outline"} onClick={async () => { if (!user) return needLogin(); await toggleFavorite(p.id); reload(); }} aria-label="Favorito">
              <Heart className={cn("h-4 w-4", fav && "fill-current")} />
            </Button>
          </div>
          {canPayByCard && !isOwner && <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500"><ShieldCheck className="h-3.5 w-3.5" />Pago seguro con tarjeta a través de Stripe. Envío incluido en el precio.</p>}
          {!user && <p className="mt-3 text-sm text-neutral-500"><Link href="/auth/login" className="font-medium text-ink underline">Inicia sesión</Link> para comprar, consultar o guardar.</p>}

          {upside != null && (
            <div className="mt-7 rounded-3xl bg-ink p-5 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-neutral-400">Precio de referencia de reventa</p>
                  <p className="mt-1 font-mono text-2xl font-semibold">{money(p.ref_resale_price)}</p>
                  <p className={cn("mt-1 text-sm", upside > 0 ? "text-lime-300" : "text-red-300")}>{upside > 0 ? "+" : ""}{money(upside)} bruto frente al precio publicado</p>
                </div>
                <ButtonLink href={`/herramientas/calculadora?compra=${p.price}&venta=${p.ref_resale_price}`} size="sm"><Calculator className="h-4 w-4" />Calcular</ButtonLink>
              </div>
              <p className="mt-3 flex gap-1.5 border-t border-white/10 pt-3 text-xs text-neutral-400"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Fuente indicada por el vendedor: {p.ref_source}. FLIPMARKET no verifica este dato.</p>
            </div>
          )}

          <div className="mt-8">
            <h2 className="mb-2 font-semibold">Descripción</h2>
            <p className="whitespace-pre-line text-neutral-700">{p.description || "Sin descripción."}</p>
            <p className="mt-3 text-xs text-neutral-400">Publicado {timeAgo(p.created_at)} · Stock: {p.stock}</p>
          </div>

          {p.store && (
            <Link href={`/tienda/${p.store.slug}`} className="mt-8 flex items-center gap-4 rounded-3xl border border-neutral-200 p-4 transition hover:border-ink">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-ink font-bold text-lime-400">{p.store.name.slice(0, 2).toUpperCase()}</div>
              <div className="flex-1">
                <p className="flex items-center gap-1 font-semibold">{p.store.name} {p.store.verified && <BadgeCheck className="h-4 w-4 text-lime-600" />}</p>
                <p className="text-sm text-neutral-500">{p.store.location} · Ver tienda</p>
              </div>
            </Link>
          )}
          {!isOwner && (
            <button onClick={() => setModal("report")} className="mt-5 flex items-center gap-1.5 text-xs text-neutral-500 hover:text-red-600">
              <Flag className="h-3.5 w-3.5" /> Reportar este anuncio
            </button>
          )}
        </div>
      </div>

      {related.data && related.data.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">Más en {categoryLabel(p.category)}</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{related.data.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      <RequestModal open={modal === "question" || modal === "purchase"} kind={modal === "purchase" ? "purchase" : "question"} price={p.price} productId={p.id} onClose={() => setModal(null)} />
      <ReportModal open={modal === "report"} productId={p.id} onClose={() => setModal(null)} />
    </div>
  );
}

function RequestModal({ open, kind, price, productId, onClose }: { open: boolean; kind: "question" | "purchase"; price: number; productId: string; onClose: () => void }) {
  const toast = useToast();
  const [msg, setMsg] = useState("");
  const [offer, setOffer] = useState(price.toString());
  const [busy, setBusy] = useState(false);
  useEffect(() => { setOffer(price.toString()); setMsg(""); }, [open, price]);
  return (
    <Modal open={open} onClose={onClose} title={kind === "purchase" ? "Solicitud de compra" : "Consultar al vendedor"}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        if (kind === "question" && msg.trim().length < 3) return toast("Escribe tu pregunta", "error");
        const o = Number(offer);
        if (kind === "purchase" && (!isFinite(o) || o <= 0)) return toast("Introduce un precio válido", "error");
        setBusy(true);
        try {
          await api.createRequest({ product_id: productId, kind, message: msg.trim().slice(0, 1000), offer_price: kind === "purchase" ? o : null });
          toast(kind === "purchase" ? "Solicitud enviada al vendedor" : "Consulta enviada");
          onClose();
        } catch (err) { toast((err as Error).message, "error"); } finally { setBusy(false); }
      }}>
        {kind === "purchase" && (
          <Field label="Precio ofrecido (€)" hint="El vendedor puede aceptar o rechazar tu solicitud.">
            <Input type="number" step="0.01" min="0.01" value={offer} onChange={(e) => setOffer(e.target.value)} required />
          </Field>
        )}
        <Field label={kind === "purchase" ? "Mensaje (opcional)" : "Tu pregunta"}>
          <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={1000} placeholder={kind === "purchase" ? "Ej.: ¿Podrías enviarlo esta semana?" : "Ej.: ¿Incluye la caja original?"} />
        </Field>
        {kind === "purchase" && <Notice tone="pending">Esto no realiza ningún pago: envía tu oferta al vendedor. Si la acepta, acordad juntos cómo pagar.</Notice>}
        <Button type="submit" variant="dark" className="w-full" loading={busy}>{kind === "purchase" ? "Enviar solicitud (sin pago)" : "Enviar"}</Button>
      </form>
    </Modal>
  );
}

function ReportModal({ open, productId, onClose }: { open: boolean; productId: string; onClose: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Reportar anuncio">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { await api.reportProduct({ product_id: productId, reason, details: details.slice(0, 1000) }); toast("Gracias. El equipo de moderación lo revisará."); onClose(); }
        catch (err) { toast((err as Error).message, "error"); } finally { setBusy(false); }
      }}>
        <Field label="Motivo"><Select value={reason} onChange={(e) => setReason(e.target.value)}>{REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
        <Field label="Detalles (opcional)"><Textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} /></Field>
        <Button type="submit" variant="danger" className="w-full" loading={busy}>Enviar reporte</Button>
      </form>
    </Modal>
  );
}
