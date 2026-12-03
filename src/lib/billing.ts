"use client";
import { isDemoMode } from "./config";
import { accessToken } from "./data/supabase";

export type BillingResult = { kind: "redirect"; url: string } | { kind: "not_configured"; message: string } | { kind: "demo" } | { kind: "error"; message: string };

async function call(path: string, body: unknown): Promise<BillingResult> {
  if (isDemoMode) return { kind: "demo" };
  const token = await accessToken();
  if (!token) return { kind: "error", message: "Inicia sesión de nuevo." };
  try {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 503) return { kind: "not_configured", message: j.error ?? "Stripe está pendiente de configuración." };
    if (!r.ok || !j.url) return { kind: "error", message: j.error ?? "No se pudo iniciar el pago." };
    return { kind: "redirect", url: j.url };
  } catch {
    return { kind: "error", message: "Error de red." };
  }
}

export const startSubscription = (plan: "pro" | "business") => call("/api/stripe/checkout", { plan });
export const openBillingPortal = () => call("/api/stripe/portal", {});
export const payCampaign = (campaignId: string) => call("/api/stripe/ads-checkout", { campaignId });
