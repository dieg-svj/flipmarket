import { z } from "zod";
import { providers } from "@/lib/pricing/providers";
import { queryFromInput } from "@/lib/pricing/types";

export const dynamic = "force-dynamic";
const Body = z.object({ input: z.string().trim().min(2).max(500) });

/** Consulta todas las fuentes de precios configuradas en paralelo. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Introduce un producto o una URL válida." }, { status: 400 });
  const { query, fromUrl, host } = queryFromInput(parsed.data.input);
  const results = await Promise.all(providers.map((p) => p.search(query)));
  return Response.json({ query, fromUrl, host, results });
}
