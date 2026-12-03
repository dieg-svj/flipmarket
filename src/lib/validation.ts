import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Introduce un email válido");
export const passwordSchema = z.string().min(8, "Mínimo 8 caracteres").max(72, "Máximo 72 caracteres").regex(/[A-Za-z]/, "Incluye al menos una letra").regex(/\d/, "Incluye al menos un número");

export const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Introduce tu nombre").max(80),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["buyer", "seller"]),
  terms: z.literal(true, { message: "Debes aceptar las condiciones" }),
});

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, "Introduce tu contraseña") });

export const storeSchema = z.object({
  name: z.string().trim().min(2, "Mínimo 2 caracteres").max(60),
  slug: z.string().trim().regex(/^[a-z0-9-]{3,48}$/, "Solo minúsculas, números y guiones (3–48)"),
  description: z.string().trim().max(600, "Máximo 600 caracteres"),
  location: z.string().trim().max(60),
  avatar_url: z.string().nullable(),
});

const money = z.coerce.number({ message: "Número no válido" }).min(0, "No puede ser negativo").max(1_000_000);

export const productSchema = z
  .object({
    title: z.string().trim().min(3, "Mínimo 3 caracteres").max(120),
    description: z.string().trim().max(4000),
    price: money.refine((n) => n > 0, "Debe ser mayor que 0"),
    category: z.enum(["tecnologia", "moda", "zapatillas", "videojuegos", "coleccionismo", "hogar", "accesorios", "otros"]),
    condition: z.enum(["nuevo", "como_nuevo", "buen_estado", "usado", "para_piezas"]),
    stock: z.coerce.number().int("Entero").min(0).max(9999),
    location: z.string().trim().max(60),
    shipping_available: z.boolean(),
    ref_resale_price: z.union([z.literal("").transform(() => null), money]).nullable(),
    ref_source: z.string().trim().max(200).nullable(),
    purchase_cost: z.union([z.literal("").transform(() => null), money]).nullable(),
    notes: z.string().max(1000),
    status: z.enum(["active", "paused"]),
    images: z.array(z.string()).max(6),
  })
  .refine((v) => v.ref_resale_price == null || (v.ref_source && v.ref_source.length >= 3), { path: ["ref_source"], message: "Indica de dónde sale el precio de referencia" });

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "_");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
