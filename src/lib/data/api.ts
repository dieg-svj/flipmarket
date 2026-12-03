import type {
  AdminStats, Campaign, CampaignStatus, CampaignType, PlanId, Product, ProductFilters, ProductPrivate,
  Order, ProductStatus, Payment, Profile, Report, ReportStatus, RequestStatus, Role, SellerStats, Store, TradeRequest,
} from "../types";

export type ProductInput = Pick<
  Product,
  "title" | "description" | "price" | "category" | "condition" | "images" | "stock" | "location" | "shipping_available" | "ref_resale_price" | "ref_source"
> & { status?: ProductStatus; purchase_cost?: number | null; notes?: string };

export type StoreInput = Pick<Store, "name" | "slug" | "description" | "avatar_url" | "location">;

export class ApiError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

/** Contrato único de datos. Dos implementaciones: Supabase (real) y Demo (localStorage). */
export interface DataApi {
  mode: "supabase" | "demo";

  // ── Autenticación
  getProfile(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  signUp(input: { email: string; password: string; full_name: string; role: Role }): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  updateProfile(patch: Partial<Pick<Profile, "full_name" | "avatar_url" | "role">>): Promise<Profile>;
  uploadImage(file: File, folder: string): Promise<string>;

  // ── Tiendas
  getStoreBySlug(slug: string): Promise<Store | null>;
  getMyStore(): Promise<Store | null>;
  saveMyStore(input: StoreInput): Promise<Store>;
  listStores(limit?: number): Promise<(Store & { product_count: number; total_favorites: number })[]>;

  // ── Productos
  listProducts(f?: ProductFilters): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  getProductPrivate(id: string): Promise<ProductPrivate | null>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: string, input: Partial<ProductInput>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  recordView(productId: string): Promise<void>;

  // ── Favoritos
  listFavoriteIds(): Promise<string[]>;
  listFavorites(): Promise<Product[]>;
  toggleFavorite(productId: string): Promise<boolean>;

  // ── Solicitudes (consultas y compras)
  createRequest(input: { product_id: string; kind: TradeRequest["kind"]; message: string; offer_price: number | null }): Promise<void>;
  listIncomingRequests(): Promise<TradeRequest[]>;
  listOutgoingRequests(): Promise<TradeRequest[]>;
  updateRequestStatus(id: string, status: RequestStatus): Promise<void>;

  // ── Estadísticas de vendedor
  getSellerStats(days?: number): Promise<SellerStats>;

  // ── FLIP ADS
  listActiveAds(type: CampaignType | "any", category?: string): Promise<(Campaign & { product: Product })[]>;
  recordAdEvent(campaignId: string, kind: "impression" | "click" | "visit"): Promise<void>;
  listMyCampaigns(): Promise<Campaign[]>;
  createCampaign(input: { product_id: string; type: CampaignType; days: number }): Promise<Campaign>;
  /** Solo modo demo: activa sin cobro y lo deja marcado como demo. */
  activateCampaignDemo(id: string): Promise<void>;
  cancelCampaign(id: string): Promise<void>;

  // ── Suscripción
  /** Solo modo demo (sin Stripe): cambio de plan sin cobro, marcado como demo. */
  changePlanDemo(plan: PlanId): Promise<void>;
  cancelPlanDemo(): Promise<void>;
  listMyPayments(): Promise<Payment[]>;

  // ── Pedidos pagados con tarjeta (Stripe Connect)
  listOrders(side: "buyer" | "seller"): Promise<Order[]>;
  markOrderShipped(id: string, tracking: string): Promise<void>;
  markOrderDelivered(id: string): Promise<void>;

  // ── Reportes
  reportProduct(input: { product_id: string; reason: string; details: string }): Promise<void>;

  // ── Administración
  admin: {
    stats(): Promise<AdminStats>;
    listUsers(): Promise<Profile[]>;
    setUserRole(id: string, role: Role): Promise<void>;
    setUserSuspended(id: string, suspended: boolean): Promise<void>;
    listProducts(status?: ProductStatus | ""): Promise<Product[]>;
    setProductStatus(id: string, status: ProductStatus): Promise<void>;
    listStores(): Promise<(Store & { product_count: number; owner_email: string })[]>;
    setStoreVerified(id: string, verified: boolean): Promise<void>;
    listCampaigns(): Promise<Campaign[]>;
    setCampaignStatus(id: string, status: CampaignStatus): Promise<void>;
    listPayments(): Promise<Payment[]>;
    listReports(): Promise<Report[]>;
    setReportStatus(id: string, status: ReportStatus): Promise<void>;
  };
}

export function buildDaily(dates: string[], days: number) {
  const map = new Map<string, number>();
  const out: { date: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    map.set(k, 0);
  }
  for (const iso of dates) {
    const k = iso.slice(0, 10);
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
  }
  map.forEach((value, date) => out.push({ date, value }));
  return out;
}
