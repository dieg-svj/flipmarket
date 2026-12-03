import type { Campaign, CategoryId, Condition, Product, Profile, Report, Store, TradeRequest } from "../types";

/**
 * DATOS DE DEMOSTRACIÓN. Todo lo de este archivo es ficticio y solo se usa en modo demo
 * (sin Supabase). Los precios de referencia son ejemplos inventados para probar la interfaz
 * y están marcados como tales en la UI (`is_demo: true`).
 */

const daysAgo = (d: number, h = 0) => new Date(Date.now() - d * 86400000 - h * 3600000).toISOString();

export const DEMO_PASSWORD = "demo1234";

export const seedProfiles: Profile[] = [
  { id: "u_admin", email: "admin@flipmarket.demo", full_name: "Equipo FLIPMARKET", avatar_url: null, role: "admin", plan: "business", plan_status: "active", cancel_at_period_end: false, current_period_end: null, suspended: false, created_at: daysAgo(120) },
  { id: "u_seller", email: "vendedor@flipmarket.demo", full_name: "Lucía Romero", avatar_url: null, role: "seller", plan: "pro", plan_status: "active", cancel_at_period_end: false, current_period_end: daysAgo(-18), suspended: false, created_at: daysAgo(90) },
  { id: "u_buyer", email: "comprador@flipmarket.demo", full_name: "Marcos Vidal", avatar_url: null, role: "buyer", plan: "free", plan_status: "none", cancel_at_period_end: false, current_period_end: null, suspended: false, created_at: daysAgo(30) },
  { id: "u_s2", email: "retro@flipmarket.demo", full_name: "Pablo Iglesias Ruiz", avatar_url: null, role: "seller", plan: "business", plan_status: "active", cancel_at_period_end: false, current_period_end: daysAgo(-9), suspended: false, created_at: daysAgo(200) },
  { id: "u_s3", email: "sneaker@flipmarket.demo", full_name: "Aitana Gómez", avatar_url: null, role: "seller", plan: "pro", plan_status: "active", cancel_at_period_end: false, current_period_end: daysAgo(-3), suspended: false, created_at: daysAgo(160) },
  { id: "u_s4", email: "vintage@flipmarket.demo", full_name: "Hugo Martín", avatar_url: null, role: "seller", plan: "free", plan_status: "none", cancel_at_period_end: false, current_period_end: null, suspended: false, created_at: daysAgo(75) },
  { id: "u_s5", email: "casa@flipmarket.demo", full_name: "Nerea Sanz", avatar_url: null, role: "seller", plan: "pro", plan_status: "active", cancel_at_period_end: true, current_period_end: daysAgo(-12), suspended: false, created_at: daysAgo(60) },
];

export const seedStores: Store[] = [
  { id: "s_lucia", owner_id: "u_seller", slug: "lucia-tech", name: "Lucía Tech Flips", description: "Electrónica revisada y probada. Envíos en 24 h desde Valencia.", avatar_url: null, location: "Valencia", verified: true, created_at: daysAgo(88) },
  { id: "s_retro", owner_id: "u_s2", slug: "retro-vault", name: "Retro Vault", description: "Consolas, cartuchos y coleccionismo retro. Todo testeado.", avatar_url: null, location: "Madrid", verified: true, created_at: daysAgo(198) },
  { id: "s_sneak", owner_id: "u_s3", slug: "sole-district", name: "Sole District", description: "Zapatillas 100 % verificadas. Ediciones limitadas y básicos.", avatar_url: null, location: "Barcelona", verified: true, created_at: daysAgo(150) },
  { id: "s_vint", owner_id: "u_s4", slug: "segunda-piel", name: "Segunda Piel", description: "Moda vintage seleccionada a mano.", avatar_url: null, location: "Sevilla", verified: false, created_at: daysAgo(70) },
  { id: "s_casa", owner_id: "u_s5", slug: "casa-nerea", name: "Casa Nerea", description: "Hogar, diseño y pequeños electrodomésticos.", avatar_url: null, location: "Bilbao", verified: false, created_at: daysAgo(58) },
  { id: "s_admin", owner_id: "u_admin", slug: "flipmarket-picks", name: "FLIPMARKET Picks", description: "Tienda oficial de demostración.", avatar_url: null, location: "Online", verified: true, created_at: daysAgo(118) },
];

type Row = [string, CategoryId, Condition, number, number | null, string, string, number, number, number];
// [título, categoría, estado, precio, ref reventa, store, descripción, vistas, favs, díasAtrás]
const rows: Row[] = [
  ["Smartphone 128 GB · batería 89 %", "tecnologia", "buen_estado", 329, 420, "s_lucia", "Libre de fábrica, sin arañazos en pantalla. Incluye cable y funda.", 412, 38, 2],
  ["Portátil ultraligero 13\" 16 GB RAM", "tecnologia", "como_nuevo", 640, 790, "s_lucia", "Procesador de última generación, 512 GB SSD. Caja original.", 288, 41, 5],
  ["Auriculares inalámbricos con cancelación de ruido", "tecnologia", "como_nuevo", 145, 210, "s_lucia", "Usados dos semanas. Estuche y cable USB-C incluidos.", 530, 77, 1],
  ["Tablet 10,9\" 64 GB Wi-Fi", "tecnologia", "buen_estado", 260, 330, "s_lucia", "Pequeña marca en la esquina trasera. Funciona perfecta.", 198, 19, 9],
  ["Smartwatch deportivo GPS", "accesorios", "nuevo", 119, 165, "s_lucia", "Precintado. Regalo duplicado.", 154, 22, 3],
  ["Consola portátil híbrida + 2 mandos", "videojuegos", "buen_estado", 210, 265, "s_retro", "Con base, cargador y funda rígida.", 610, 92, 4],
  ["Consola 16 bits original con caja", "videojuegos", "usado", 95, 150, "s_retro", "Caja con desgaste. Probada con 3 juegos.", 377, 64, 6],
  ["Lote 12 cartuchos clásicos", "videojuegos", "usado", 140, 230, "s_retro", "Todos probados. Etiquetas en buen estado.", 299, 51, 11],
  ["Mando pro inalámbrico", "videojuegos", "como_nuevo", 45, 62, "s_retro", "Sin drift. Cable incluido.", 120, 9, 2],
  ["Carta holográfica 1.ª edición (gradada 8)", "coleccionismo", "como_nuevo", 380, 520, "s_retro", "Encapsulada. Certificado visible en fotos.", 845, 133, 8],
  ["Figura de vinilo edición limitada", "coleccionismo", "nuevo", 60, 95, "s_retro", "Caja sin abrir. Numerada.", 210, 30, 13],
  ["Zapatillas running retro talla 42", "zapatillas", "nuevo", 110, 170, "s_sneak", "Con caja y etiquetas. Factura disponible.", 702, 118, 1],
  ["Zapatillas baloncesto mid «Chicago» talla 43", "zapatillas", "como_nuevo", 230, 310, "s_sneak", "Usadas una vez. Sin creasing.", 920, 164, 3],
  ["Zapatillas skate suede talla 41", "zapatillas", "buen_estado", 48, 75, "s_sneak", "Suela con poco uso.", 133, 12, 10],
  ["Zapatillas trail impermeables talla 44", "zapatillas", "nuevo", 85, 120, "s_sneak", "Talla grande, ideal 43,5.", 96, 8, 7],
  ["Chaqueta vaquera vintage años 90", "moda", "buen_estado", 38, 65, "s_vint", "Talla M. Lavado claro.", 240, 33, 4],
  ["Sudadera universitaria vintage", "moda", "usado", 25, 48, "s_vint", "Talla L, tejido grueso.", 175, 21, 12],
  ["Bolso de piel artesanal", "moda", "como_nuevo", 70, 110, "s_vint", "Piel curtida vegetal.", 140, 26, 6],
  ["Gafas de sol acetato", "accesorios", "como_nuevo", 35, null, "s_vint", "Lentes polarizadas, sin rayas.", 66, 5, 15],
  ["Cafetera superautomática", "hogar", "buen_estado", 180, 260, "s_casa", "Descalcificada. Molinillo perfecto.", 310, 37, 5],
  ["Lámpara de diseño nórdico", "hogar", "como_nuevo", 55, 85, "s_casa", "Bombilla E27 incluida.", 98, 14, 9],
  ["Robot aspirador con mapeo", "hogar", "buen_estado", 140, 199, "s_casa", "Base de carga y cepillos nuevos.", 265, 29, 3],
  ["Batidora de vaso 1.200 W", "hogar", "nuevo", 49, null, "s_casa", "Sin estrenar.", 44, 3, 14],
  ["Cámara mirrorless + objetivo 15-45", "tecnologia", "buen_estado", 390, 480, "s_admin", "18.000 disparos. Dos baterías.", 455, 57, 2],
  ["Teclado mecánico 75 % hot-swap", "tecnologia", "como_nuevo", 75, 105, "s_admin", "Switches lineales lubricados.", 188, 24, 6],
  ["Altavoz bluetooth resistente al agua", "tecnologia", "nuevo", 59, 79, "s_admin", "Precintado.", 76, 6, 1],
  ["Reloj automático vintage", "accesorios", "usado", 160, 240, "s_admin", "Revisado en relojería en 2026.", 333, 48, 7],
  ["Bicicleta plegable 20\"", "otros", "buen_estado", 210, 280, "s_admin", "6 velocidades. Recién revisada.", 154, 17, 8],
  ["Monopatín eléctrico 25 km/h", "otros", "usado", 190, null, "s_admin", "Batería al 85 % de capacidad.", 201, 15, 10],
  ["Vinilo edición coleccionista", "coleccionismo", "nuevo", 32, 55, "s_admin", "Vinilo de color, precintado.", 87, 11, 4],
];

export const seedProducts: Product[] = rows.map((r, i) => {
  const store = seedStores.find((s) => s.id === r[5])!;
  return {
    id: `p_${i + 1}`,
    store_id: store.id,
    owner_id: store.owner_id,
    title: r[0],
    category: r[1],
    condition: r[2],
    price: r[3],
    ref_resale_price: r[4],
    ref_source: r[4] ? "Ejemplo de demostración (no es un dato de mercado real)" : null,
    description: r[6],
    images: [],
    status: "active",
    stock: 1,
    location: store.location,
    shipping_available: true,
    views_count: r[7],
    favorites_count: r[8],
    is_demo: true,
    created_at: daysAgo(r[9], i),
    updated_at: daysAgo(r[9], i),
  };
});
// Un producto pendiente de moderación y otro pausado para probar paneles
seedProducts.push({
  ...seedProducts[0], id: "p_pending", title: "Perfume 100 ml precintado", category: "otros", condition: "nuevo", price: 45, ref_resale_price: null, ref_source: null,
  description: "Pendiente de revisión por el equipo.", store_id: "s_vint", owner_id: "u_s4", status: "pending_review", views_count: 0, favorites_count: 0, location: "Sevilla",
});
seedProducts.push({
  ...seedProducts[1], id: "p_paused", title: "Monitor 27\" 144 Hz", price: 150, ref_resale_price: 190, status: "paused", views_count: 61, favorites_count: 4,
});

const camp = (id: string, product_id: string, owner_id: string, type: Campaign["type"], days: number, startedDaysAgo: number, imp: number, clk: number, vis: number, cost: number): Campaign => ({
  id, product_id, owner_id, type, days,
  starts_at: daysAgo(startedDaysAgo), ends_at: daysAgo(startedDaysAgo - days),
  cost_cents: cost, status: startedDaysAgo > days ? "ended" : "active",
  impressions: imp, clicks: clk, product_visits: vis, paid_demo: true, created_at: daysAgo(startedDaysAgo),
});

export const seedCampaigns: Campaign[] = [
  camp("c_1", "p_3", "u_seller", "home_featured", 7, 2, 1840, 96, 88, 2794),
  camp("c_2", "p_13", "u_s3", "visibility_boost", 14, 5, 5210, 301, 276, 7829),
  camp("c_3", "p_6", "u_s2", "category_priority", 7, 1, 960, 54, 50, 1133),
  camp("c_4", "p_10", "u_s2", "home_featured", 7, 3, 1320, 112, 101, 2271),
  camp("c_5", "p_1", "u_seller", "promoted_badge", 14, 3, 2100, 74, 70, 1109),
  camp("c_6", "p_20", "u_s5", "category_priority", 7, 20, 2400, 88, 80, 1398),
];

export const seedRequests: TradeRequest[] = [
  { id: "r_1", kind: "purchase", product_id: "p_2", buyer_id: "u_buyer", seller_id: "u_seller", buyer_name: "Marcos Vidal", message: "Me interesa, ¿puedes enviarlo esta semana?", offer_price: 620, status: "open", created_at: daysAgo(0, 3) },
  { id: "r_2", kind: "question", product_id: "p_1", buyer_id: "u_buyer", seller_id: "u_seller", buyer_name: "Marcos Vidal", message: "¿Tiene algún golpe en el marco?", offer_price: null, status: "open", created_at: daysAgo(1) },
  { id: "r_3", kind: "purchase", product_id: "p_4", buyer_id: "u_s4", seller_id: "u_seller", buyer_name: "Hugo Martín", message: "Lo compro al precio publicado.", offer_price: 260, status: "completed", created_at: daysAgo(6) },
  { id: "r_4", kind: "purchase", product_id: "p_5", buyer_id: "u_s5", seller_id: "u_seller", buyer_name: "Nerea Sanz", message: "", offer_price: 115, status: "completed", created_at: daysAgo(12) },
];

export const seedReports: Report[] = [
  { id: "rep_1", product_id: "p_19", reporter_id: "u_buyer", reason: "Posible falsificación", details: "Las fotos parecen de catálogo.", status: "open", created_at: daysAgo(1) },
  { id: "rep_2", product_id: "p_29", reporter_id: null, reason: "Información engañosa", details: "No indica el estado de la batería en la descripción.", status: "resolved", created_at: daysAgo(9) },
];

/** Visitas de ejemplo para que el panel del vendedor demo tenga gráficas. */
export function seedViews(): { product_id: string; created_at: string }[] {
  const out: { product_id: string; created_at: string }[] = [];
  const mine = seedProducts.filter((p) => p.owner_id === "u_seller");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let d = 29; d >= 0; d--) {
    const n = Math.round(8 + (29 - d) * 0.9 + rnd() * 12);
    for (let k = 0; k < n; k++) out.push({ product_id: mine[Math.floor(rnd() * mine.length)].id, created_at: daysAgo(d, Math.floor(rnd() * 20)) });
  }
  return out;
}
