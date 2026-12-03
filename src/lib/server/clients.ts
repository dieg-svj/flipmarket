import "server-only";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { serverEnv } from "./env";

export function supabaseAdmin() {
  if (!serverEnv.supabaseUrl || !serverEnv.supabaseService) return null;
  return createClient(serverEnv.supabaseUrl, serverEnv.supabaseService, { auth: { persistSession: false } });
}

export function stripe() {
  if (!serverEnv.stripeSecret) return null;
  return new Stripe(serverEnv.stripeSecret);
}

/** Valida el JWT de Supabase enviado como `Authorization: Bearer <token>`. */
export async function userFromRequest(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const admin = supabaseAdmin();
  if (!token || !admin) return null;
  const { data } = await admin.auth.getUser(token);
  if (!data.user) return null;
  const { data: profile } = await admin.from("profiles").select("*").eq("id", data.user.id).single();
  if (!profile || profile.suspended) return null;
  return profile as { id: string; email: string; plan: "free" | "pro" | "business"; stripe_customer_id: string | null; full_name: string };
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });
export const notConfigured = (service: string) =>
  json({ error: `${service} está pendiente de configuración en el servidor.`, code: "not_configured", service }, 503);
