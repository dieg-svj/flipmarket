import type { CampaignType, CategoryId, Condition, PlanId } from "./types";

export const CATEGORIES: { id: CategoryId; label: string; icon: string }[] = [
  { id: "tecnologia", label: "Tecnología", icon: "Laptop" },
  { id: "moda", label: "Moda", icon: "Shirt" },
  { id: "zapatillas", label: "Zapatillas", icon: "Footprints" },
  { id: "videojuegos", label: "Videojuegos", icon: "Gamepad2" },
  { id: "coleccionismo", label: "Coleccionismo", icon: "Gem" },
  { id: "hogar", label: "Hogar", icon: "Home" },
  { id: "accesorios", label: "Accesorios", icon: "Watch" },
  { id: "otros", label: "Otros", icon: "Boxes" },
];
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "Otros";

export const CONDITIONS: { id: Condition; label: string }[] = [
  { id: "nuevo", label: "Nuevo" },
  { id: "como_nuevo", label: "Como nuevo" },
  { id: "buen_estado", label: "Buen estado" },
  { id: "usado", label: "Usado" },
  { id: "para_piezas", label: "Para piezas" },
];
export const conditionLabel = (id: string) => CONDITIONS.find((c) => c.id === id)?.label ?? id;

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthly: number;
  maxListings: number;
  adDiscount: number; // 0..1
  tagline: string;
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "free", name: "Free", priceMonthly: 0, maxListings: 3, adDiscount: 0,
    tagline: "Para empezar a vender y calcular.",
    features: ["Hasta 3 anuncios activos", "Calculadora de beneficios", "Acceso básico al marketplace", "Tienda pública"],
  },
  {
    id: "pro", name: "Pro", priceMonthly: 9.99, maxListings: 30, adDiscount: 0.2, highlight: true,
    tagline: "Para revendedores que van en serio.",
    features: ["Hasta 30 anuncios activos", "Analizador de productos", "Estadísticas avanzadas", "Más herramientas de comparación", "20 % de descuento en FLIP ADS"],
  },
  {
    id: "business", name: "Business", priceMonthly: 24.99, maxListings: 200, adDiscount: 0.35,
    tagline: "Para tiendas y marcas con volumen.",
    features: ["Hasta 200 anuncios activos", "Estadísticas profesionales", "Herramientas avanzadas", "Gestión de inventario y costes", "Funciones comerciales adicionales", "35 % de descuento en FLIP ADS"],
  },
];
export const getPlan = (id: PlanId) => PLANS.find((p) => p.id === id) ?? PLANS[0];

export const AD_PRODUCTS: { id: CampaignType; name: string; description: string; pricePerDayCents: number; icon: string }[] = [
  { id: "home_featured", name: "Destacado en portada", description: "Tu producto en la sección «Promocionados» de la página principal.", pricePerDayCents: 499, icon: "Home" },
  { id: "category_priority", name: "Prioridad en categoría", description: "Aparece primero en Explorar dentro de su categoría.", pricePerDayCents: 249, icon: "TrendingUp" },
  { id: "promoted_badge", name: "Etiqueta promocionado", description: "Insignia «Promocionado» que destaca tu tarjeta en el catálogo.", pricePerDayCents: 99, icon: "Tag" },
  { id: "visibility_boost", name: "Campaña de visibilidad", description: "Portada + prioridad + etiqueta durante los días elegidos.", pricePerDayCents: 699, icon: "Rocket" },
];
export const AD_DURATIONS = [3, 7, 14, 30];

export function campaignCostCents(type: CampaignType, days: number, plan: PlanId) {
  const base = AD_PRODUCTS.find((a) => a.id === type)!.pricePerDayCents * days;
  return Math.round(base * (1 - getPlan(plan).adDiscount));
}

export const REPORT_REASONS = [
  "Producto prohibido o ilegal",
  "Posible falsificación",
  "Información engañosa",
  "Precio fraudulento",
  "Contenido ofensivo",
  "Spam o duplicado",
  "Otro",
];

/** Comisión de FLIPMARKET en ventas pagadas con tarjeta (Stripe Connect). */
export const PLATFORM_FEE_PERCENT = 5;
/** Importe mínimo que Stripe permite cobrar en euros (en céntimos). */
export const MIN_CHARGE_CENTS = 50;
export const platformFeeCents = (amountCents: number) => Math.round((amountCents * PLATFORM_FEE_PERCENT) / 100);
