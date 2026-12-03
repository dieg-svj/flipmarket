"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SITE_URL, SUPABASE_ANON_KEY, SUPABASE_URL } from "../config";
import type { Campaign, Product, Profile, Store } from "../types";
import { ApiError, buildDaily, type DataApi } from "./api";

let client: SupabaseClient | null = null;
export function sb() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

const STORE_COLS = "store:stores(id,slug,name,avatar_url,verified,location,card_payments)";
const LITE = "product:products(id,title,price,images,category)";

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new ApiError(res.error.message);
  return res.data;
}
async function uidOrThrow() {
  const { data } = await sb().auth.getUser();
  if (!data.user) throw new ApiError("Debes iniciar sesión.", "auth");
  return data.user.id;
}
const num = (p: any): Product => ({ ...p, price: Number(p.price), ref_resale_price: p.ref_resale_price == null ? null : Number(p.ref_resale_price) });

export const supabaseApi: DataApi = {
  mode: "supabase",

  async getProfile() {
    const { data } = await sb().auth.getUser();
    if (!data.user) return null;
    const { data: p } = await sb().from("profiles").select("*").eq("id", data.user.id).maybeSingle();
    return (p as Profile) ?? null;
  },
  onAuthChange(cb) {
    const { data } = sb().auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  },
  async signUp({ email, password, full_name, role }) {
    const { data, error } = await sb().auth.signUp({
      email, password,
      options: { data: { full_name, role: role === "seller" ? "seller" : "buyer" }, emailRedirectTo: `${SITE_URL}/cuenta` },
    });
    if (error) throw new ApiError(error.message);
    return { needsConfirmation: !data.session };
  },
  async signIn(email, password) {
    const { error } = await sb().auth.signInWithPassword({ email, password });
    if (error) throw new ApiError(error.message === "Invalid login credentials" ? "Email o contraseña incorrectos." : error.message);
  },
  async signOut() {
    await sb().auth.signOut();
  },
  async requestPasswordReset(email) {
    const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}/auth/nueva-contrasena` });
    if (error) throw new ApiError(error.message);
  },
  async updatePassword(password) {
    const { error } = await sb().auth.updateUser({ password });
    if (error) throw new ApiError(error.message);
  },
  async updateProfile(patch) {
    const id = await uidOrThrow();
    return check(await sb().from("profiles").update(patch).eq("id", id).select("*").single()) as Profile;
  },
  async uploadImage(file, folder) {
    const id = await uidOrThrow();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${id}/${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb().storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new ApiError(error.message);
    return sb().storage.from("product-images").getPublicUrl(path).data.publicUrl;
  },

  async getStoreBySlug(slug) {
    return (check(await sb().from("stores").select("*").eq("slug", slug).maybeSingle()) as Store) ?? null;
  },
  async getMyStore() {
    const { data } = await sb().auth.getUser();
    if (!data.user) return null;
    return (check(await sb().from("stores").select("*").eq("owner_id", data.user.id).maybeSingle()) as Store) ?? null;
  },
  async saveMyStore(input) {
    const id = await uidOrThrow();
    const existing = await this.getMyStore();
    const res = existing
      ? await sb().from("stores").update(input).eq("id", existing.id).select("*").single()
      : await sb().from("stores").insert({ ...input, owner_id: id }).select("*").single();
    if (res.error?.code === "23505") throw new ApiError("Esa URL de tienda ya está en uso.");
    return check(res) as Store;
  },
  async listStores(limit = 12) {
    const stores = check(await sb().from("stores").select("*, products(favorites_count,status)").limit(100)) as any[];
    return stores
      .map((s) => {
        const active = (s.products ?? []).filter((p: any) => p.status === "active");
        const { products, ...rest } = s;
        return { ...rest, product_count: active.length, total_favorites: active.reduce((a: number, p: any) => a + p.favorites_count, 0) };
      })
      .filter((s) => s.product_count > 0)
      .sort((a, b) => b.total_favorites - a.total_favorites)
      .slice(0, limit);
  },

  async listProducts(f = {}) {
    let q = sb().from("products").select(`*, ${STORE_COLS}`);
    q = f.includeInactive ? q.neq("status", "removed") : q.eq("status", "active");
    if (f.storeId) q = q.eq("store_id", f.storeId);
    if (f.ownerId) q = q.eq("owner_id", f.ownerId);
    if (f.category) q = q.eq("category", f.category);
    if (f.condition) q = q.eq("condition", f.condition);
    if (f.minPrice != null) q = q.gte("price", f.minPrice);
    if (f.maxPrice != null) q = q.lte("price", f.maxPrice);
    if (f.q) q = q.or(`title.ilike.%${f.q.replace(/[%,()]/g, " ")}%,description.ilike.%${f.q.replace(/[%,()]/g, " ")}%`);
    if (f.sort === "opportunity") q = q.not("ref_resale_price", "is", null);
    const order: Record<string, [string, boolean]> = {
      recent: ["created_at", false], popular: ["views_count", false], price_asc: ["price", true], price_desc: ["price", false], opportunity: ["created_at", false],
    };
    const [col, asc] = order[f.sort ?? "recent"];
    q = q.order(col, { ascending: asc }).limit(f.sort === "opportunity" ? 200 : f.limit ?? 120);
    let list = (check(await q) as any[]).map(num);
    if (f.sort === "opportunity") {
      list.sort((a, b) => (b.ref_resale_price! - b.price) / (b.price || 1) - (a.ref_resale_price! - a.price) / (a.price || 1));
      if (f.limit) list = list.slice(0, f.limit);
    }
    return list;
  },
  async getProduct(id) {
    const p = check(await sb().from("products").select(`*, ${STORE_COLS}`).eq("id", id).maybeSingle());
    return p ? num(p) : null;
  },
  async getProductPrivate(id) {
    return (check(await sb().from("product_private").select("*").eq("product_id", id).maybeSingle()) as any) ?? null;
  },
  async createProduct(input) {
    const id = await uidOrThrow();
    const store = await this.getMyStore();
    if (!store) throw new ApiError("Primero crea tu tienda.", "no_store");
    const { purchase_cost, notes, ...rest } = input;
    const p = check(await sb().from("products").insert({ ...rest, owner_id: id, store_id: store.id }).select(`*, ${STORE_COLS}`).single());
    await sb().from("product_private").upsert({ product_id: (p as any).id, owner_id: id, purchase_cost: purchase_cost ?? null, notes: notes ?? "" });
    return num(p);
  },
  async updateProduct(id, input) {
    const uid = await uidOrThrow();
    const { purchase_cost, notes, ...rest } = input;
    const p = check(await sb().from("products").update(rest).eq("id", id).select(`*, ${STORE_COLS}`).single());
    if (purchase_cost !== undefined || notes !== undefined) {
      const patch: any = { product_id: id, owner_id: uid };
      if (purchase_cost !== undefined) patch.purchase_cost = purchase_cost;
      if (notes !== undefined) patch.notes = notes;
      await sb().from("product_private").upsert(patch);
    }
    return num(p);
  },
  async deleteProduct(id) {
    check(await sb().from("products").delete().eq("id", id));
  },
  async recordView(productId) {
    await sb().rpc("record_view", { pid: productId });
  },

  async listFavoriteIds() {
    const { data } = await sb().auth.getUser();
    if (!data.user) return [];
    return (check(await sb().from("favorites").select("product_id")) as any[]).map((f) => f.product_id);
  },
  async listFavorites() {
    await uidOrThrow();
    const rows = check(await sb().from("favorites").select(`product:products(*, ${STORE_COLS})`).order("created_at", { ascending: false })) as any[];
    return rows.map((r) => r.product).filter(Boolean).map(num);
  },
  async toggleFavorite(productId) {
    const id = await uidOrThrow();
    const { data } = await sb().from("favorites").select("product_id").eq("product_id", productId).maybeSingle();
    if (data) {
      check(await sb().from("favorites").delete().eq("product_id", productId).eq("user_id", id));
      return false;
    }
    check(await sb().from("favorites").insert({ user_id: id, product_id: productId }));
    return true;
  },

  async createRequest({ product_id, kind, message, offer_price }) {
    const me = await this.getProfile();
    if (!me) throw new ApiError("Debes iniciar sesión.", "auth");
    const p = await this.getProduct(product_id);
    if (!p) throw new ApiError("Producto no disponible.");
    check(await sb().from("requests").insert({ product_id, kind, message, offer_price, buyer_id: me.id, seller_id: p.owner_id, buyer_name: me.full_name }));
  },
  async listIncomingRequests() {
    const id = await uidOrThrow();
    return check(await sb().from("requests").select(`*, ${LITE}`).eq("seller_id", id).order("created_at", { ascending: false })) as any;
  },
  async listOutgoingRequests() {
    const id = await uidOrThrow();
    return check(await sb().from("requests").select(`*, ${LITE}`).eq("buyer_id", id).order("created_at", { ascending: false })) as any;
  },
  async updateRequestStatus(id, status) {
    check(await sb().from("requests").update({ status }).eq("id", id));
  },

  async getSellerStats(days = 30) {
    const id = await uidOrThrow();
    const mine = (check(await sb().from("products").select("id,title,views_count,favorites_count,price,status").eq("owner_id", id).neq("status", "removed")) as any[]).map((p) => ({ ...p, price: Number(p.price) }));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const ids = mine.map((p) => p.id);
    const views = ids.length ? (check(await sb().from("product_views").select("created_at").in("product_id", ids).gte("created_at", since).limit(10000)) as any[]) : [];
    const reqs = check(await sb().from("requests").select("status,offer_price").eq("seller_id", id)) as any[];
    const done = reqs.filter((r) => r.status === "completed");
    return {
      totalViews: mine.reduce((a, p) => a + p.views_count, 0),
      totalFavorites: mine.reduce((a, p) => a + p.favorites_count, 0),
      activeListings: mine.filter((p) => p.status === "active").length,
      soldListings: mine.filter((p) => p.status === "sold").length,
      openRequests: reqs.filter((r) => r.status === "open").length,
      revenue: done.reduce((a, r) => a + Number(r.offer_price ?? 0), 0),
      viewsByDay: buildDaily(views.map((v) => v.created_at), days),
      topProducts: [...mine].sort((a, b) => b.views_count - a.views_count).slice(0, 5),
    };
  },

  async listActiveAds(type, category) {
    let q = sb().from("campaigns").select(`*, product:products(*, ${STORE_COLS})`).eq("status", "active").gt("ends_at", new Date().toISOString());
    if (type !== "any") q = q.in("type", [type, "visibility_boost"]);
    const rows = check(await q.limit(50)) as any[];
    return rows
      .filter((c) => c.product && c.product.status === "active" && (!category || c.product.category === category))
      .map((c) => ({ ...c, product: num(c.product) })) as (Campaign & { product: Product })[];
  },
  async recordAdEvent(campaignId, kind) {
    await sb().rpc("record_ad_event", { cid: campaignId, kind });
  },
  async listMyCampaigns() {
    const id = await uidOrThrow();
    return check(await sb().from("campaigns").select(`*, ${LITE}`).eq("owner_id", id).order("created_at", { ascending: false })) as any;
  },
  async createCampaign({ product_id, type, days }) {
    const id = await uidOrThrow();
    return check(await sb().from("campaigns").insert({ owner_id: id, product_id, type, days }).select("*").single()) as Campaign;
  },
  async activateCampaignDemo() {
    throw new ApiError("La activación sin pago solo existe en modo demo. Con Supabase, las campañas se activan al confirmarse el pago en Stripe.", "not_demo");
  },
  async cancelCampaign(id) {
    check(await sb().from("campaigns").update({ status: "cancelled" }).eq("id", id));
  },

  async changePlanDemo() {
    throw new ApiError("Los cambios de plan se gestionan con Stripe. Stripe está pendiente de configuración.", "not_configured");
  },
  async cancelPlanDemo() {
    throw new ApiError("Las cancelaciones se gestionan en el portal de Stripe. Stripe está pendiente de configuración.", "not_configured");
  },
  async listMyPayments() {
    const id = await uidOrThrow();
    return check(await sb().from("payments").select("*").eq("user_id", id).order("created_at", { ascending: false })) as any;
  },

  async listOrders(side) {
    const id = await uidOrThrow();
    return check(await sb().from("orders").select(`*, ${LITE}`).eq(side === "buyer" ? "buyer_id" : "seller_id", id).order("created_at", { ascending: false })) as any;
  },
  async markOrderShipped(id, tracking) {
    check(await sb().from("orders").update({ status: "shipped", tracking: tracking.trim().slice(0, 200) }).eq("id", id));
  },
  async markOrderDelivered(id) {
    check(await sb().from("orders").update({ status: "delivered" }).eq("id", id));
  },

  async reportProduct({ product_id, reason, details }) {
    const { data } = await sb().auth.getUser();
    check(await sb().from("reports").insert({ product_id, reason, details, reporter_id: data.user?.id ?? null }));
  },

  admin: {
    async stats() {
      const count = async (table: string, f?: (q: any) => any) => {
        let q: any = sb().from(table).select("*", { count: "exact", head: true });
        if (f) q = f(q);
        const { count: c, error } = await q;
        if (error) throw new ApiError(error.message);
        return c ?? 0;
      };
      const [users, sellers, products, activeProducts, activeCampaigns, openReports, pro, business] = await Promise.all([
        count("profiles"), count("stores"), count("products"), count("products", (q) => q.eq("status", "active")),
        count("campaigns", (q) => q.eq("status", "active")), count("reports", (q) => q.eq("status", "open")),
        count("profiles", (q) => q.eq("plan", "pro")), count("profiles", (q) => q.eq("plan", "business")),
      ]);
      const pays = check(await sb().from("payments").select("amount_cents").eq("status", "paid")) as any[];
      return { users, sellers, products, activeProducts, activeCampaigns, openReports, plans: { free: users - pro - business, pro, business }, revenueCents: pays.reduce((a, p) => a + p.amount_cents, 0) };
    },
    async listUsers() {
      return check(await sb().from("profiles").select("*").order("created_at", { ascending: false }).limit(500)) as Profile[];
    },
    async setUserRole(id, role) {
      check(await sb().from("profiles").update({ role }).eq("id", id));
    },
    async setUserSuspended(id, suspended) {
      check(await sb().from("profiles").update({ suspended }).eq("id", id));
    },
    async listProducts(status) {
      let q = sb().from("products").select(`*, ${STORE_COLS}`).order("created_at", { ascending: false }).limit(500);
      if (status) q = q.eq("status", status);
      return (check(await q) as any[]).map(num);
    },
    async setProductStatus(id, status) {
      check(await sb().from("products").update({ status }).eq("id", id));
    },
    async listStores() {
      const rows = check(await sb().from("stores").select("*, products(count), owner:profiles(email)").order("created_at", { ascending: false })) as any[];
      return rows.map(({ products, owner, ...s }) => ({ ...s, product_count: products?.[0]?.count ?? 0, owner_email: owner?.email ?? "" }));
    },
    async setStoreVerified(id, verified) {
      check(await sb().from("stores").update({ verified }).eq("id", id));
    },
    async listCampaigns() {
      return check(await sb().from("campaigns").select(`*, ${LITE}`).order("created_at", { ascending: false }).limit(500)) as any;
    },
    async setCampaignStatus(id, status) {
      const patch: any = { status };
      if (status === "active") {
        const c = check(await sb().from("campaigns").select("days").eq("id", id).single()) as any;
        patch.starts_at = new Date().toISOString();
        patch.ends_at = new Date(Date.now() + c.days * 86400000).toISOString();
      }
      check(await sb().from("campaigns").update(patch).eq("id", id));
    },
    async listPayments() {
      return check(await sb().from("payments").select("*").order("created_at", { ascending: false }).limit(500)) as any;
    },
    async listReports() {
      return check(await sb().from("reports").select("*, product:products(id,title)").order("created_at", { ascending: false })) as any;
    },
    async setReportStatus(id, status) {
      check(await sb().from("reports").update({ status }).eq("id", id));
    },
  },
};

/** Token de acceso para llamar a las rutas /api protegidas. */
export async function accessToken() {
  const { data } = await sb().auth.getSession();
  return data.session?.access_token ?? null;
}
