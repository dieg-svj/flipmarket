export interface PriceItem {
  title: string;
  price: number;
  currency: string;
  url?: string;
  condition?: string;
}

export interface ProviderResult {
  provider: string;
  label: string;
  /** "asking" = precios publicados (no ventas cerradas). "sold" = ventas reales. */
  priceKind: "asking" | "sold";
  status: "ok" | "not_configured" | "error" | "empty";
  message?: string;
  items: PriceItem[];
  fetchedAt: string;
}

export interface PriceProvider {
  id: string;
  label: string;
  isConfigured(): boolean;
  search(query: string): Promise<ProviderResult>;
}

export interface PriceSummary {
  count: number;
  min: number;
  median: number;
  max: number;
}

export function summarize(prices: number[]): PriceSummary | null {
  const p = prices.filter((x) => isFinite(x) && x > 0).sort((a, b) => a - b);
  if (!p.length) return null;
  const mid = Math.floor(p.length / 2);
  return { count: p.length, min: p[0], max: p[p.length - 1], median: p.length % 2 ? p[mid] : (p[mid - 1] + p[mid]) / 2 };
}

/** Extrae términos de búsqueda de una URL sin descargar la página. */
export function queryFromInput(input: string): { query: string; fromUrl: boolean; host?: string } {
  const t = input.trim();
  try {
    const u = new URL(t);
    const words = decodeURIComponent(u.pathname)
      .split(/[\/\-_+.]+/)
      .filter((w) => w.length > 1 && !/^\d{5,}$/.test(w) && !/^(html?|php|aspx?|itm|dp|p|product|producto|item|es|en|www)$/i.test(w))
      .slice(0, 8)
      .join(" ");
    return { query: words || u.hostname, fromUrl: true, host: u.hostname };
  } catch {
    return { query: t, fromUrl: false };
  }
}
