/** Cálculos de rentabilidad para revendedores. Funciones puras y testeables. */
export interface ProfitInput {
  buyPrice: number;
  sellPrice: number;
  shipping: number;
  /** Comisión de la plataforma en % sobre el precio de venta. */
  feePct: number;
  /** Comisión fija por venta (€). */
  feeFixed: number;
  otherCosts: number;
}

export interface ProfitResult {
  revenue: number;
  fees: number;
  totalCosts: number;
  netProfit: number;
  /** Beneficio / precio de venta. */
  marginPct: number | null;
  /** Beneficio / inversión total (ROI). */
  roiPct: number | null;
  /** Precio de venta mínimo para beneficio 0. */
  breakEven: number | null;
  score: OpportunityScore;
}

export type OpportunityScore = "alta" | "media" | "baja" | "perdida" | "sin_datos";

export function calcProfit(i: ProfitInput): ProfitResult {
  const fees = i.sellPrice * (i.feePct / 100) + (i.sellPrice > 0 ? i.feeFixed : 0);
  const investment = i.buyPrice + i.shipping + i.otherCosts;
  const totalCosts = investment + fees;
  const netProfit = i.sellPrice - totalCosts;
  const marginPct = i.sellPrice > 0 ? (netProfit / i.sellPrice) * 100 : null;
  const roiPct = investment > 0 ? (netProfit / investment) * 100 : null;
  const denom = 1 - i.feePct / 100;
  const breakEven = denom > 0 ? (investment + i.feeFixed) / denom : null;
  return { revenue: i.sellPrice, fees, totalCosts, netProfit, marginPct, roiPct, breakEven, score: scoreFrom(roiPct, netProfit, i.sellPrice) };
}

export function scoreFrom(roiPct: number | null, netProfit: number, sellPrice: number): OpportunityScore {
  if (!sellPrice || roiPct == null) return "sin_datos";
  if (netProfit < 0) return "perdida";
  if (roiPct >= 40 && netProfit >= 15) return "alta";
  if (roiPct >= 15) return "media";
  return "baja";
}

export const SCORE_META: Record<OpportunityScore, { label: string; tone: string; value: number }> = {
  alta: { label: "Oportunidad alta", tone: "bg-lime-400 text-ink", value: 90 },
  media: { label: "Oportunidad media", tone: "bg-ink text-lime-300", value: 60 },
  baja: { label: "Margen ajustado", tone: "bg-neutral-200 text-ink", value: 30 },
  perdida: { label: "Pérdidas", tone: "bg-red-100 text-red-700", value: 8 },
  sin_datos: { label: "Sin datos suficientes", tone: "bg-neutral-100 text-neutral-500", value: 0 },
};

/** Comisiones habituales como punto de partida editable (el usuario debe verificarlas). */
export const FEE_PRESETS: { id: string; label: string; feePct: number; feeFixed: number }[] = [
  { id: "flipmarket", label: "FLIPMARKET (0 %)", feePct: 0, feeFixed: 0 },
  { id: "custom10", label: "Plataforma genérica 10 %", feePct: 10, feeFixed: 0 },
  { id: "custom13", label: "Marketplace 13 % + 0,35 €", feePct: 13, feeFixed: 0.35 },
  { id: "custom5", label: "Venta directa 5 %", feePct: 5, feeFixed: 0 },
];
