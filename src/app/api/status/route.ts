import { integrationStatus } from "@/lib/server/env";

export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(integrationStatus());
}
