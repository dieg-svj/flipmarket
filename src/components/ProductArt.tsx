import { Icon } from "./Icon";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/cn";

/**
 * Ilustración generada para productos sin foto (los de demostración).
 * Determinista a partir del id: cada producto tiene su propia composición.
 */
const PALETTES = [
  ["#0A0A0A", "#1F1F1F", "#C6F432"],
  ["#F4F4F2", "#E7E7E2", "#0A0A0A"],
  ["#EEFCC2", "#D3F75A", "#0A0A0A"],
  ["#141414", "#2E2E2E", "#E0F98A"],
  ["#FAFAF7", "#EDEDE8", "#5E7A0C"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function ProductArt({ id, category, className, iconSize = 56 }: { id: string; category: string; className?: string; iconSize?: number }) {
  const h = hash(id);
  const [bg, mid, fg] = PALETTES[h % PALETTES.length];
  const icon = CATEGORIES.find((c) => c.id === category)?.icon ?? "Box";
  const rot = (h % 40) - 20;
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)} style={{ background: `radial-gradient(120% 90% at ${20 + (h % 60)}% 10%, ${mid} 0%, ${bg} 70%)` }}>
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-40 blur-2xl" style={{ background: fg }} />
      <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: `linear-gradient(${fg} 1px, transparent 1px), linear-gradient(90deg, ${fg} 1px, transparent 1px)`, backgroundSize: "22px 22px" }} />
      <div className="absolute inset-0 grid place-items-center">
        <div style={{ transform: `rotate(${rot}deg)` }}>
          <Icon name={icon} size={iconSize} strokeWidth={1.25} color={fg} />
        </div>
      </div>
    </div>
  );
}

export function ProductImage({ src, id, category, alt, className, iconSize }: { src?: string; id: string; category: string; alt: string; className?: string; iconSize?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={cn("h-full w-full object-cover", className)} loading="lazy" />;
  }
  return <ProductArt id={id} category={category} className={className} iconSize={iconSize} />;
}
