import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        ink: { DEFAULT: "#0A0A0A", 900: "#0A0A0A", 800: "#141414", 700: "#1F1F1F", 600: "#2E2E2E" },
        lime: { DEFAULT: "#C6F432", 50: "#F7FEE0", 100: "#EEFCC2", 200: "#E0F98A", 300: "#D3F75A", 400: "#C6F432", 500: "#A9D61C", 600: "#84A812", 700: "#5E7A0C" },
      },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        card: "0 1px 2px rgba(10,10,10,.04), 0 8px 24px -12px rgba(10,10,10,.12)",
        lift: "0 2px 4px rgba(10,10,10,.06), 0 24px 48px -20px rgba(10,10,10,.25)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
      },
      animation: {
        "fade-up": "fade-up .6s cubic-bezier(.2,.7,.2,1) both",
        marquee: "marquee 40s linear infinite",
        "pulse-dot": "pulseDot 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
