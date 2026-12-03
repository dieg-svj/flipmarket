import "server-only";

export const serverEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  stripeSecret: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  stripePricePro: process.env.STRIPE_PRICE_PRO ?? "",
  stripePriceBusiness: process.env.STRIPE_PRICE_BUSINESS ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ebayClientId: process.env.EBAY_CLIENT_ID ?? "",
  ebayClientSecret: process.env.EBAY_CLIENT_SECRET ?? "",
  ebayMarketplace: process.env.EBAY_MARKETPLACE_ID ?? "EBAY_ES",
};

export const integrationStatus = () => ({
  supabase: Boolean(serverEnv.supabaseUrl && serverEnv.supabaseAnon),
  supabaseService: Boolean(serverEnv.supabaseService),
  stripe: Boolean(serverEnv.stripeSecret && serverEnv.stripePricePro && serverEnv.stripePriceBusiness),
  stripeWebhook: Boolean(serverEnv.stripeWebhookSecret),
  ebay: Boolean(serverEnv.ebayClientId && serverEnv.ebayClientSecret),
});
