export type Role = "buyer" | "seller" | "admin";
export type PlanId = "free" | "pro" | "business";
export type PlanStatus = "active" | "trialing" | "past_due" | "canceled" | "incomplete" | "none";

export type CategoryId =
  | "tecnologia" | "moda" | "zapatillas" | "videojuegos"
  | "coleccionismo" | "hogar" | "accesorios" | "otros";

export type Condition = "nuevo" | "como_nuevo" | "buen_estado" | "usado" | "para_piezas";
export type ProductStatus = "active" | "paused" | "sold" | "pending_review" | "removed";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: Role;
  plan: PlanId;
  plan_status: PlanStatus;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
  suspended: boolean;
  created_at: string;
}

export interface Store {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string;
  avatar_url: string | null;
  location: string;
  verified: boolean;
  /** La tienda acepta pago con tarjeta (Stripe Connect activo). Lo gestiona el servidor. */
  card_payments?: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  owner_id: string;
  title: string;
  description: string;
  price: number;
  category: CategoryId;
  condition: Condition;
  images: string[];
  status: ProductStatus;
  stock: number;
  location: string;
  shipping_available: boolean;
  /** Precio de referencia de reventa indicado por el vendedor (opcional). */
  ref_resale_price: number | null;
  /** De dónde sale ese precio de referencia (texto libre, obligatorio si hay precio). */
  ref_source: string | null;
  views_count: number;
  favorites_count: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  store?: Pick<Store, "id" | "slug" | "name" | "avatar_url" | "verified" | "location" | "card_payments">;
}

/** Datos privados del vendedor: solo él los ve (RLS). */
export interface ProductPrivate {
  product_id: string;
  owner_id: string;
  purchase_cost: number | null;
  notes: string;
}

export type CampaignType = "home_featured" | "category_priority" | "promoted_badge" | "visibility_boost";
export type CampaignStatus = "pending_payment" | "active" | "ended" | "cancelled" | "rejected";

export interface Campaign {
  id: string;
  owner_id: string;
  product_id: string;
  type: CampaignType;
  days: number;
  starts_at: string | null;
  ends_at: string | null;
  cost_cents: number;
  status: CampaignStatus;
  impressions: number;
  clicks: number;
  product_visits: number;
  paid_demo: boolean;
  created_at: string;
  product?: Pick<Product, "id" | "title" | "price" | "category" | "images">;
}

export type RequestKind = "question" | "purchase";
export type RequestStatus = "open" | "accepted" | "rejected" | "completed";

export interface TradeRequest {
  id: string;
  kind: RequestKind;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  buyer_name: string;
  message: string;
  offer_price: number | null;
  status: RequestStatus;
  created_at: string;
  product?: Pick<Product, "id" | "title" | "price" | "images" | "category">;
}

export type ReportStatus = "open" | "resolved" | "dismissed";
export interface Report {
  id: string;
  product_id: string;
  reporter_id: string | null;
  reason: string;
  details: string;
  status: ReportStatus;
  created_at: string;
  product?: Pick<Product, "id" | "title">;
}

export interface Payment {
  id: string;
  user_id: string;
  kind: "subscription" | "promotion";
  amount_cents: number;
  currency: string;
  status: "paid" | "failed" | "refunded" | "demo";
  description: string;
  created_at: string;
}

export interface ProductFilters {
  q?: string;
  category?: CategoryId | "";
  condition?: Condition | "";
  minPrice?: number;
  maxPrice?: number;
  sort?: "recent" | "popular" | "price_asc" | "price_desc" | "opportunity";
  storeId?: string;
  ownerId?: string;
  limit?: number;
  includeInactive?: boolean;
}

export interface DailyPoint { date: string; value: number }

export interface SellerStats {
  totalViews: number;
  totalFavorites: number;
  activeListings: number;
  soldListings: number;
  openRequests: number;
  revenue: number;
  viewsByDay: DailyPoint[];
  topProducts: Pick<Product, "id" | "title" | "views_count" | "favorites_count" | "price" | "status">[];
}

export interface AdminStats {
  users: number;
  sellers: number;
  products: number;
  activeProducts: number;
  activeCampaigns: number;
  openReports: number;
  plans: Record<PlanId, number>;
  revenueCents: number;
}

export type OrderStatus = "paid" | "shipped" | "delivered" | "refund_pending" | "refunded";

/** Pedido pagado con tarjeta (Stripe Connect). Lo crea el webhook. */
export interface Order {
  id: string;
  product_id: string | null;
  product_title: string;
  buyer_id: string | null;
  seller_id: string | null;
  amount_cents: number;
  fee_cents: number;
  currency: string;
  status: OrderStatus;
  buyer_email: string;
  shipping_name: string;
  shipping_address: string;
  tracking: string;
  created_at: string;
  updated_at: string;
  product?: Pick<Product, "id" | "title" | "price" | "images" | "category"> | null;
}
