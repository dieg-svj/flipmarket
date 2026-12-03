import "server-only";
import { serverEnv } from "../server/env";
import type { PriceProvider, ProviderResult } from "./types";

/**
 * Registro de fuentes de precios. Para añadir una nueva API (Keepa, StockX, Wallapop partner,
 * PriceAPI, etc.) implementa `PriceProvider` y añádela a `providers`.
 * Regla: si no hay credenciales, devuelve `not_configured`. Nunca se inventan precios.
 */

const base = (p: PriceProvider, kind: ProviderResult["priceKind"]): Omit<ProviderResult, "status" | "items"> => ({
  provider: p.id, label: p.label, priceKind: kind, fetchedAt: new Date().toISOString(),
});

let ebayToken: { value: string; exp: number } | null = null;
async function getEbayToken() {
  if (ebayToken && ebayToken.exp > Date.now() + 60000) return ebayToken.value;
  const auth = Buffer.from(`${serverEnv.ebayClientId}:${serverEnv.ebayClientSecret}`).toString("base64");
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`eBay OAuth ${res.status}`);
  const j = await res.json();
  ebayToken = { value: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return ebayToken.value;
}

export const ebayProvider: PriceProvider = {
  id: "ebay",
  label: "eBay (anuncios activos)",
  isConfigured: () => Boolean(serverEnv.ebayClientId && serverEnv.ebayClientSecret),
  async search(query) {
    const b = base(this, "asking");
    if (!this.isConfigured()) return { ...b, status: "not_configured", items: [], message: "Añade EBAY_CLIENT_ID y EBAY_CLIENT_SECRET para activar esta fuente." };
    try {
      const token = await getEbayToken();
      const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(query)}&limit=30`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "X-EBAY-C-MARKETPLACE-ID": serverEnv.ebayMarketplace }, cache: "no-store" });
      if (!res.ok) return { ...b, status: "error", items: [], message: `eBay respondió ${res.status}` };
      const j = await res.json();
      const items = (j.itemSummaries ?? [])
        .filter((i: any) => i.price?.value)
        .map((i: any) => ({ title: i.title, price: Number(i.price.value), currency: i.price.currency, url: i.itemWebUrl, condition: i.condition }));
      return { ...b, status: items.length ? "ok" : "empty", items };
    } catch (e) {
      return { ...b, status: "error", items: [], message: (e as Error).message };
    }
  },
};

/** Fuentes previstas pero sin integrar todavía: se muestran como pendientes. */
const placeholder = (id: string, label: string, kind: ProviderResult["priceKind"]): PriceProvider => ({
  id, label, isConfigured: () => false,
  async search() {
    return { ...base(this, kind), status: "not_configured", items: [], message: "Integración preparada, pendiente de contrato/API key." };
  },
});

export const providers: PriceProvider[] = [
  ebayProvider,
  placeholder("sold_data", "Histórico de ventas cerradas", "sold"),
  placeholder("amazon", "Precios de retail (Amazon / Keepa)", "asking"),
];
