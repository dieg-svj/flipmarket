import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="10" fill="#0A0A0A" />
      <path d="M10 21.5 16.5 10.5l3 5 2.5-4" stroke="#C6F432" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="22" cy="11.5" r="2.2" fill="#C6F432" />
    </svg>
  );
}

export function Logo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label="FLIPMARKET inicio">
      <LogoMark className={dark ? "[&>rect]:fill-lime-400 [&>path]:stroke-ink [&>circle]:fill-ink" : ""} />
      <span className={cn("text-[17px] font-bold tracking-[-0.04em]", dark ? "text-white" : "text-ink")}>
        FLIP<span className={dark ? "text-lime-400" : "text-neutral-400"}>MARKET</span>
      </span>
    </Link>
  );
}
