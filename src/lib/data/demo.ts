"use client";
import { campaignCostCents, getPlan } from "../constants";
import type { Campaign, Payment, Product, ProductPrivate, Profile, Report, Store, TradeRequest } from "../types";
import { ApiError, buildDaily, type DataApi } from "./api";
import { DEMO_PASSWORD, seedCampaigns, seedProducts, seedProfiles, seedReports, seedRequests, seedStores, seedViews } from "./seed";

/**
 * MODO DEMO — Implementación local en localStorage.
 * No es segura (los datos están en tu navegador) y no conecta con ningún servicio.
 * Sirve para probar la experiencia completa antes de configurar Supabase y Stripe.
 */

const KEY = "flipmarket_demo_v1";
const SESSION = "flipmarket_demo_session";

interface DB {
  profiles: Profile[];
  passwords: Record<string, string>; // email -> sha256
  stores: Store[];
  products: Product[];
  privates: ProductPrivate[];
  favorites: { user_id: string; product_id: string }[];
  views: { product_id: string; created_at: string }[];
  campaigns: Campaign[];
  requests: TradeRequest[];
  reports: Report[];
  payments: Payment[];
}

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
const now = () => new Date().toISOString();
const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60));

async function sha(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

let cache: DB | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<DB> {
  if (cache) return cache;
  const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
  if (raw) {
    cache = JSON.parse(raw) as DB;
    return cache;
  }
  const h = await sha(DEMO_PASSWORD);
  cache = {
    profiles: structuredClone(seedProfiles),
    passwords: Object.fromEntries(seedProfiles.map((p) => [p.email, h])),
    stores: structuredClone(seedStores),
    products: structuredClone(seedProducts),
    privates: [
      { product_id: "p_1", owner_id: "u_seller", purchase_cost: 240, notes: "Comprado en lote" },
      { product_id: "p_2", owner_id: "u_seller", purchase_cost: 520, notes: "" },
      { product_id: "p_3", owner_id: "u_seller", purchase_cost: 95, notes: "" },
    ],
    favorites: [{ user_id: "u_buyer", product_id: "p_13" }, { user_id: "u_buyer", product_id: "p_10" }, { user_id: "u_seller", product_id: "p_6" }],
    views: seedViews(),
    campaigns: structuredClone(seedCampaigns),
    requests: structuredClone(seedRequests),
    reports: structuredClone(seedReports),
    payments: [
      { id: "pay_1", user_id: "u_seller", kind: "subscription", amount_cents: 999, currency: "eur", status: "demo", description: "Plan Pro (demo, sin cobro)", created_at: new Date(Date.now() - 12 * 86400000).toISOString() },
      { id: "pay_2", user_id: "u_seller", kind: "promotion", amount_cents: 2794, currency: "eur", status: "demo", description: "FLIP ADS · Destacado en portada 7 días (demo)", created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
    ],
  };
  save();
  return cache;
}

function save() {
  if (cache && typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(cache));
}

export function resetDemoData() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(SESSION);
  cache = null;
  listeners.forEach((l) => l());
}

function sessionId() {
  return typeof window !== "undefined" ? localStorage.getItem(SESSION) : null;
}
async function me(db: DB) {
  const id = sessionId();
  return id ? db.profiles.find((p) => p.id === id) ?? null : null;
}
async function requireUser(db: DB) {
  const u = await me(db);
  if (!u) throw new ApiError("Debes iniciar sesión.", "auth");
  if (u.suspended) throw new ApiError("Tu cuenta está suspendida.", "suspended");
  return u;
}
async function requireAdmin(db: DB) {
  const u = await requireUser(db);
  if (u.role !== "admin") throw new ApiError("Acceso solo para administradores.", "forbidden");
  return u;
}
function withStore(db: DB, p: Product): Product {
  const s = db.stores.find((x) => x.id === p.store_id);
  return { ...p, store: s ? { id: s.id, slug: s.slug, name: s.name, avatar_url: s.avatar_url, verified: s.verified, location: s.location } : undefined };
}
function prodLite(db: DB, id: string) {
  const p = db.products.find((x) => x.id === id);
  return p ? { id: p.id, title: p.title, price: p.price, images: p.images, category: p.category } : undefined;
}
function refreshCampaigns(db: DB) {
  const t = Date.now();
  for (const c of db.campaigns) if (c.status === "active" && c.ends_at && new Date(c.ends_at).getTime() < t) c.status = "ended";
}
function activeCount(db: DB, owner: string) {
  return db.products.filter((p) => p.owner_id === owner && (p.status === "active" || p.status === "pending_review")).length;
}

export const demoApi: DataApi = {
  mode: "demo",

  async getProfile() {
    const db = await load();
    return delay(await me(db));
  },
  onAuthChange(cb) {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === SESSION && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  },
  async signUp({ email, password, full_name, role }) {
    const db = await load();
    email = email.trim().toLowerCase();
    if (db.profiles.some((p) => p.email === email)) throw new ApiError("Ya existe una cuenta con ese email.");
    const p: Profile = { id: uid("u"), email, full_name, avatar_url: null, role: role === "admin" ? "buyer" : role, plan: "free", plan_status: "none", cancel_at_period_end: false, current_period_end: null, suspended: false, created_at: now() };
    db.profiles.push(p);
    db.passwords[email] = await sha(password);
    save();
    localStorage.setItem(SESSION, p.id);
    listeners.forEach((l) => l());
    return { needsConfirmation: false };
  },
  async signIn(email, password) {
    const db = await load();
    email = email.trim().toLowerCase();
    const p = db.profiles.find((x) => x.email === email);
    if (!p || db.passwords[email] !== (await sha(password))) throw new ApiError("Email o contraseña incorrectos.");
    if (p.suspended) throw new ApiError("Tu cuenta está suspendida. Contacta con soporte.");
    localStorage.setItem(SESSION, p.id);
    listeners.forEach((l) => l());
  },
  async signOut() {
    localStorage.removeItem(SESSION);
    listeners.forEach((l) => l());
  },
  async requestPasswordReset() {
    throw new ApiError("En modo demo no se envían emails. Configura Supabase para activar la recuperación de contraseña.", "not_configured");
  },
  async updatePassword(password) {
    const db = await load();
    const u = await requireUser(db);
    db.passwords[u.email] = await sha(password);
    save();
  },
  async updateProfile(patch) {
    const db = await load();
    const u = await requireUser(db);
    if (patch.role === "admin" && u.role !== "admin") throw new ApiError("No puedes asignarte el rol de administrador.");
    Object.assign(u, patch);
    save();
    listeners.forEach((l) => l());
    return { ...u };
  },
  async uploadImage(file) {
    // En demo, la imagen se reduce y se guarda como data URL en localStorage.
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.78);
  },

  async getStoreBySlug(slug) {
    const db = await load();
    return delay(db.stores.find((s) => s.slug === slug) ?? null);
  },
  async getMyStore() {
    const db = await load();
    const u = await me(db);
    return delay(u ? db.stores.find((s) => s.owner_id === u.id) ?? null : null);
  },
  async saveMyStore(input) {
    const db = await load();
    const u = await requireUser(db);
    if (db.stores.some((s) => s.slug === input.slug && s.owner_id !== u.id)) throw new ApiError("Esa URL de tienda ya está en uso.");
    let s = db.stores.find((x) => x.owner_id === u.id);
    if (s) Object.assign(s, input);
    else {
      s = { id: uid("s"), owner_id: u.id, verified: false, created_at: now(), ...input };
      db.stores.push(s);
      if (u.role === "buyer") u.role = "seller";
    }
    save();
    listeners.forEach((l) => l());
    return { ...s };
  },
  async listStores(limit = 12) {
    const db = await load();
    return delay(
      db.stores
        .map((s) => {
          const ps = db.products.filter((p) => p.store_id === s.id && p.status === "active");
          return { ...s, product_count: ps.length, total_favorites: ps.reduce((a, p) => a + p.favorites_count, 0) };
        })
        .filter((s) => s.product_count > 0)
        .sort((a, b) => b.total_favorites - a.total_favorites)
        .slice(0, limit),
    );
  },

  async listProducts(f = {}) {
    const db = await load();
    let list = db.products.filter((p) => (f.includeInactive ? p.status !== "removed" : p.status === "active"));
    if (f.storeId) list = list.filter((p) => p.store_id === f.storeId);
    if (f.ownerId) list = list.filter((p) => p.owner_id === f.ownerId);
    if (f.category) list = list.filter((p) => p.category === f.category);
    if (f.condition) list = list.filter((p) => p.condition === f.condition);
    if (f.minPrice != null) list = list.filter((p) => p.price >= f.minPrice!);
    if (f.maxPrice != null) list = list.filter((p) => p.price <= f.maxPrice!);
    if (f.q) {
      const q = f.q.toLowerCase();
      list = list.filter((p) => (p.title + " " + p.description).toLowerCase().includes(q));
    }
    const opp = (p: Product) => (p.ref_resale_price ? (p.ref_resale_price - p.price) / p.price : -1);
    const sorters: Record<string, (a: Product, b: Product) => number> = {
      recent: (a, b) => b.created_at.localeCompare(a.created_at),
      popular: (a, b) => b.views_count + b.favorites_count * 5 - (a.views_count + a.favorites_count * 5),
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      opportunity: (a, b) => opp(b) - opp(a),
    };
    if (f.sort === "opportunity") list = list.filter((p) => p.ref_resale_price);
    list = [...list].sort(sorters[f.sort ?? "recent"]);
    if (f.limit) list = list.slice(0, f.limit);
    return delay(list.map((p) => withStore(db, p)));
  },
  async getProduct(id) {
    const db = await load();
    const p = db.products.find((x) => x.id === id);
    if (!p) return null;
    const u = await me(db);
    if (p.status !== "active" && p.status !== "sold" && p.owner_id !== u?.id && u?.role !== "admin") return null;
    return delay(withStore(db, p));
  },
  async getProductPrivate(id) {
    const db = await load();
    const u = await me(db);
    return delay(db.privates.find((x) => x.product_id === id && x.owner_id === u?.id) ?? null);
  },
  async createProduct(input) {
    const db = await load();
    const u = await requireUser(db);
    const store = db.stores.find((s) => s.owner_id === u.id);
    if (!store) throw new ApiError("Primero crea tu tienda.", "no_store");
    const limit = getPlan(u.plan).maxListings;
    if (activeCount(db, u.id) >= limit && (input.status ?? "active") === "active")
      throw new ApiError(`Tu plan ${getPlan(u.plan).name} permite ${limit} anuncios activos. Mejora tu plan o pausa otro anuncio.`, "limit");
    const { purchase_cost, notes, ...rest } = input;
    const p: Product = { ...rest, id: uid("p"), store_id: store.id, owner_id: u.id, status: input.status ?? "active", views_count: 0, favorites_count: 0, is_demo: false, created_at: now(), updated_at: now() };
    db.products.push(p);
    db.privates.push({ product_id: p.id, owner_id: u.id, purchase_cost: purchase_cost ?? null, notes: notes ?? "" });
    save();
    return withStore(db, p);
  },
  async updateProduct(id, input) {
    const db = await load();
    const u = await requireUser(db);
    const p = db.products.find((x) => x.id === id);
    if (!p || (p.owner_id !== u.id && u.role !== "admin")) throw new ApiError("No tienes permiso para editar este producto.");
    if (input.status === "active" && p.status !== "active" && activeCount(db, p.owner_id) >= getPlan(u.plan).maxListings)
      throw new ApiError("Has alcanzado el límite de anuncios activos de tu plan.", "limit");
    if (p.status === "removed" && u.role !== "admin") throw new ApiError("Este anuncio fue retirado por moderación.");
    const { purchase_cost, notes, ...rest } = input;
    Object.assign(p, rest, { updated_at: now() });
    if (purchase_cost !== undefined || notes !== undefined) {
      let priv = db.privates.find((x) => x.product_id === id);
      if (!priv) db.privates.push((priv = { product_id: id, owner_id: p.owner_id, purchase_cost: null, notes: "" }));
      if (purchase_cost !== undefined) priv.purchase_cost = purchase_cost;
      if (notes !== undefined) priv.notes = notes;
    }
    save();
    return withStore(db, p);
  },
  async deleteProduct(id) {
    const db = await load();
    const u = await requireUser(db);
    const p = db.products.find((x) => x.id === id);
    if (!p || (p.owner_id !== u.id && u.role !== "admin")) throw new ApiError("No tienes permiso.");
    db.products = db.products.filter((x) => x.id !== id);
    db.campaigns = db.campaigns.filter((c) => c.product_id !== id);
    save();
  },
  async recordView(productId) {
    const db = await load();
    const p = db.products.find((x) => x.id === productId);
    const u = await me(db);
    if (!p || p.owner_id === u?.id) return;
    p.views_count++;
    db.views.push({ product_id: productId, created_at: now() });
    save();
  },

  async listFavoriteIds() {
    const db = await load();
    const u = await me(db);
    return u ? db.favorites.filter((f) => f.user_id === u.id).map((f) => f.product_id) : [];
  },
  async listFavorites() {
    const db = await load();
    const u = await requireUser(db);
    const ids = db.favorites.filter((f) => f.user_id === u.id).map((f) => f.product_id);
    return delay(db.products.filter((p) => ids.includes(p.id) && p.status !== "removed").map((p) => withStore(db, p)));
  },
  async toggleFavorite(productId) {
    const db = await load();
    const u = await requireUser(db);
    const p = db.products.find((x) => x.id === productId);
    const i = db.favorites.findIndex((f) => f.user_id === u.id && f.product_id === productId);
    if (i >= 0) {
      db.favorites.splice(i, 1);
      if (p) p.favorites_count = Math.max(0, p.favorites_count - 1);
    } else {
      db.favorites.push({ user_id: u.id, product_id: productId });
      if (p) p.favorites_count++;
    }
    save();
    return i < 0;
  },

  async createRequest({ product_id, kind, message, offer_price }) {
    const db = await load();
    const u = await requireUser(db);
    const p = db.products.find((x) => x.id === product_id);
    if (!p || p.status !== "active") throw new ApiError("Este producto ya no está disponible.");
    if (p.owner_id === u.id) throw new ApiError("No puedes enviarte solicitudes a ti mismo.");
    db.requests.push({ id: uid("r"), kind, product_id, buyer_id: u.id, seller_id: p.owner_id, buyer_name: u.full_name, message, offer_price, status: "open", created_at: now() });
    save();
  },
  async listIncomingRequests() {
    const db = await load();
    const u = await requireUser(db);
    return delay(db.requests.filter((r) => r.seller_id === u.id).map((r) => ({ ...r, product: prodLite(db, r.product_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async listOutgoingRequests() {
    const db = await load();
    const u = await requireUser(db);
    return delay(db.requests.filter((r) => r.buyer_id === u.id).map((r) => ({ ...r, product: prodLite(db, r.product_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async updateRequestStatus(id, status) {
    const db = await load();
    const u = await requireUser(db);
    const r = db.requests.find((x) => x.id === id);
    if (!r || r.seller_id !== u.id) throw new ApiError("No tienes permiso.");
    r.status = status;
    if (status === "completed") {
      const p = db.products.find((x) => x.id === r.product_id);
      if (p) {
        p.stock = Math.max(0, p.stock - 1);
        if (p.stock === 0) p.status = "sold";
      }
    }
    save();
  },

  async getSellerStats(days = 30) {
    const db = await load();
    const u = await requireUser(db);
    const mine = db.products.filter((p) => p.owner_id === u.id && p.status !== "removed");
    const ids = new Set(mine.map((p) => p.id));
    const since = Date.now() - days * 86400000;
    const views = db.views.filter((v) => ids.has(v.product_id) && new Date(v.created_at).getTime() >= since);
    const done = db.requests.filter((r) => r.seller_id === u.id && r.status === "completed");
    return delay({
      totalViews: mine.reduce((a, p) => a + p.views_count, 0),
      totalFavorites: mine.reduce((a, p) => a + p.favorites_count, 0),
      activeListings: mine.filter((p) => p.status === "active").length,
      soldListings: mine.filter((p) => p.status === "sold").length + done.length,
      openRequests: db.requests.filter((r) => r.seller_id === u.id && r.status === "open").length,
      revenue: done.reduce((a, r) => a + (r.offer_price ?? 0), 0),
      viewsByDay: buildDaily(views.map((v) => v.created_at), days),
      topProducts: [...mine].sort((a, b) => b.views_count - a.views_count).slice(0, 5),
    });
  },

  async listActiveAds(type, category) {
    const db = await load();
    refreshCampaigns(db);
    const types = type === "any" ? null : type === "home_featured" || type === "category_priority" ? [type, "visibility_boost"] : [type, "visibility_boost"];
    return delay(
      db.campaigns
        .filter((c) => c.status === "active" && (!types || types.includes(c.type)))
        .map((c) => ({ ...c, product: withStore(db, db.products.find((p) => p.id === c.product_id)!) }))
        .filter((c) => c.product && c.product.status === "active" && (!category || c.product.category === category)),
    );
  },
  async recordAdEvent(campaignId, kind) {
    const db = await load();
    const c = db.campaigns.find((x) => x.id === campaignId);
    if (!c || c.status !== "active") return;
    if (kind === "impression") c.impressions++;
    else if (kind === "click") c.clicks++;
    else c.product_visits++;
    save();
  },
  async listMyCampaigns() {
    const db = await load();
    const u = await requireUser(db);
    refreshCampaigns(db);
    return delay(db.campaigns.filter((c) => c.owner_id === u.id).map((c) => ({ ...c, product: prodLite(db, c.product_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async createCampaign({ product_id, type, days }) {
    const db = await load();
    const u = await requireUser(db);
    const p = db.products.find((x) => x.id === product_id);
    if (!p || p.owner_id !== u.id) throw new ApiError("Solo puedes promocionar tus propios productos.");
    if (p.status !== "active") throw new ApiError("El producto debe estar activo para promocionarlo.");
    const c: Campaign = { id: uid("c"), owner_id: u.id, product_id, type, days, starts_at: null, ends_at: null, cost_cents: campaignCostCents(type, days, u.plan), status: "pending_payment", impressions: 0, clicks: 0, product_visits: 0, paid_demo: false, created_at: now() };
    db.campaigns.push(c);
    save();
    return c;
  },
  async activateCampaignDemo(id) {
    const db = await load();
    const u = await requireUser(db);
    const c = db.campaigns.find((x) => x.id === id && x.owner_id === u.id);
    if (!c) throw new ApiError("Campaña no encontrada.");
    c.status = "active";
    c.paid_demo = true;
    c.starts_at = now();
    c.ends_at = new Date(Date.now() + c.days * 86400000).toISOString();
    db.payments.push({ id: uid("pay"), user_id: u.id, kind: "promotion", amount_cents: c.cost_cents, currency: "eur", status: "demo", description: `FLIP ADS · ${c.days} días (demo, sin cobro)`, created_at: now() });
    save();
  },
  async cancelCampaign(id) {
    const db = await load();
    const u = await requireUser(db);
    const c = db.campaigns.find((x) => x.id === id && x.owner_id === u.id);
    if (!c) throw new ApiError("Campaña no encontrada.");
    c.status = "cancelled";
    save();
  },

  async changePlanDemo(plan) {
    const db = await load();
    const u = await requireUser(db);
    u.plan = plan;
    u.plan_status = plan === "free" ? "none" : "active";
    u.cancel_at_period_end = false;
    u.current_period_end = plan === "free" ? null : new Date(Date.now() + 30 * 86400000).toISOString();
    if (plan !== "free")
      db.payments.push({ id: uid("pay"), user_id: u.id, kind: "subscription", amount_cents: Math.round(getPlan(plan).priceMonthly * 100), currency: "eur", status: "demo", description: `Plan ${getPlan(plan).name} (demo, sin cobro)`, created_at: now() });
    save();
    listeners.forEach((l) => l());
  },
  async cancelPlanDemo() {
    const db = await load();
    const u = await requireUser(db);
    u.cancel_at_period_end = true;
    save();
    listeners.forEach((l) => l());
  },
  async listMyPayments() {
    const db = await load();
    const u = await requireUser(db);
    return db.payments.filter((p) => p.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  // Los pagos con tarjeta entre comprador y vendedor no existen en modo demo.
  async listOrders() {
    return [];
  },
  async markOrderShipped() {
    throw new ApiError("Los pedidos con tarjeta no están disponibles en modo demo.", "not_demo");
  },
  async markOrderDelivered() {
    throw new ApiError("Los pedidos con tarjeta no están disponibles en modo demo.", "not_demo");
  },

  async reportProduct({ product_id, reason, details }) {
    const db = await load();
    const u = await me(db);
    db.reports.push({ id: uid("rep"), product_id, reporter_id: u?.id ?? null, reason, details, status: "open", created_at: now() });
    save();
  },

  admin: {
    async stats() {
      const db = await load();
      await requireAdmin(db);
      refreshCampaigns(db);
      return {
        users: db.profiles.length,
        sellers: db.stores.length,
        products: db.products.length,
        activeProducts: db.products.filter((p) => p.status === "active").length,
        activeCampaigns: db.campaigns.filter((c) => c.status === "active").length,
        openReports: db.reports.filter((r) => r.status === "open").length,
        plans: {
          free: db.profiles.filter((p) => p.plan === "free").length,
          pro: db.profiles.filter((p) => p.plan === "pro").length,
          business: db.profiles.filter((p) => p.plan === "business").length,
        },
        revenueCents: db.payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amount_cents, 0),
      };
    },
    async listUsers() {
      const db = await load();
      await requireAdmin(db);
      return [...db.profiles].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async setUserRole(id, role) {
      const db = await load();
      const admin = await requireAdmin(db);
      if (id === admin.id) throw new ApiError("No puedes cambiar tu propio rol.");
      db.profiles.find((p) => p.id === id)!.role = role;
      save();
    },
    async setUserSuspended(id, suspended) {
      const db = await load();
      const admin = await requireAdmin(db);
      if (id === admin.id) throw new ApiError("No puedes suspenderte a ti mismo.");
      db.profiles.find((p) => p.id === id)!.suspended = suspended;
      save();
    },
    async listProducts(status) {
      const db = await load();
      await requireAdmin(db);
      return db.products.filter((p) => !status || p.status === status).map((p) => withStore(db, p)).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async setProductStatus(id, status) {
      const db = await load();
      await requireAdmin(db);
      db.products.find((p) => p.id === id)!.status = status;
      save();
    },
    async listStores() {
      const db = await load();
      await requireAdmin(db);
      return db.stores.map((s) => ({ ...s, product_count: db.products.filter((p) => p.store_id === s.id).length, owner_email: db.profiles.find((p) => p.id === s.owner_id)?.email ?? "" }));
    },
    async setStoreVerified(id, verified) {
      const db = await load();
      await requireAdmin(db);
      db.stores.find((s) => s.id === id)!.verified = verified;
      save();
    },
    async listCampaigns() {
      const db = await load();
      await requireAdmin(db);
      refreshCampaigns(db);
      return db.campaigns.map((c) => ({ ...c, product: prodLite(db, c.product_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async setCampaignStatus(id, status) {
      const db = await load();
      await requireAdmin(db);
      db.campaigns.find((c) => c.id === id)!.status = status;
      save();
    },
    async listPayments() {
      const db = await load();
      await requireAdmin(db);
      return [...db.payments].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async listReports() {
      const db = await load();
      await requireAdmin(db);
      return db.reports.map((r) => ({ ...r, product: db.products.find((p) => p.id === r.product_id) ? { id: r.product_id, title: db.products.find((p) => p.id === r.product_id)!.title } : undefined })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async setReportStatus(id, status) {
      const db = await load();
      await requireAdmin(db);
      db.reports.find((r) => r.id === id)!.status = status;
      save();
    },
  },
};
