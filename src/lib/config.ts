/**
 * Estado de las integraciones. Todo se decide a partir de variables de entorno:
 * si falta una clave, la integración se marca como "pendiente de configuración"
 * y la interfaz lo muestra. Nunca se simula que un servicio externo funciona.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
/** Visible en cliente: el servidor confirma en cada petición. */
export const isStripeEnabledPublic = process.env.NEXT_PUBLIC_STRIPE_ENABLED === "true";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Modo demo: sin Supabase, los datos viven en localStorage del navegador. */
export const isDemoMode = !isSupabaseConfigured;
