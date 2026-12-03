import "server-only";

export const serverEnv = {
  supabaseUrl: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim(),
  supabaseAnon: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim(),
  supabaseService: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim(),
  stripeSecret: (process.env.STRIPE_SECRET_KEY ?? "").trim(),
  stripeWebhookSecret: (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim(),
  stripePricePro: (process.env.STRIPE_PRICE_PRO ?? "").trim(),
  stripePriceBusiness: (process.env.STRIPE_PRICE_BUSINESS ?? "").trim(),
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").trim(),
  ebayClientId: (process.env.EBAY_CLIENT_ID ?? "").trim(),
  ebayClientSecret: (process.env.EBAY_CLIENT_SECRET ?? "").trim(),
  ebayMarketplace: (process.env.EBAY_MARKETPLACE_ID ?? "EBAY_ES").trim(),
};

export const integrationStatus = () => ({
  supabase: Boolean(serverEnv.supabaseUrl && serverEnv.supabaseAnon),
  supabaseService: Boolean(serverEnv.supabaseService),
  stripe: Boolean(serverEnv.stripeSecret && serverEnv.stripePricePro && serverEnv.stripePriceBusiness),
  stripeWebhook: Boolean(serverEnv.stripeWebhookSecret),
  // Solo indica si el formato parece correcto; nunca expone el valor.
  stripeWebhookFormatOk: /^whsec_[A-Za-z0-9]+$/.test(serverEnv.stripeWebhookSecret),
  // Pista de diagnóstico: solo los 6 primeros caracteres (prefijo público) y la longitud.
  stripeWebhookHint: { start: serverEnv.stripeWebhookSecret.slice(0, 6), length: serverEnv.stripeWebhookSecret.length },
  stripeKeyFormatOk: /^(sk|rk)_(test|live)_[A-Za-z0-9]+$/.test(serverEnv.stripeSecret),
  ebay: Boolean(serverEnv.ebayClientId && serverEnv.ebayClientSecret),
});
