const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const eur0 = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("es-ES");

export const money = (n: number | null | undefined) => (n == null || !isFinite(n) ? "—" : eur.format(n));
export const money0 = (n: number | null | undefined) => (n == null || !isFinite(n) ? "—" : eur0.format(n));
export const cents = (c: number) => eur.format(c / 100);
export const number = (n: number) => num.format(n);
export const pct = (n: number | null | undefined, digits = 1) =>
  n == null || !isFinite(n) ? "—" : `${n.toLocaleString("es-ES", { maximumFractionDigits: digits, minimumFractionDigits: digits })} %`;
export const date = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "—";
export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `hace ${Math.floor(s / 86400)} d`;
  return date(iso);
}
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 48);
