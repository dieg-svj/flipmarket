import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/ui";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DemoBanner } from "@/components/DemoBanner";

export const metadata: Metadata = {
  title: { default: "FLIPMARKET — Compra mejor. Vende más.", template: "%s · FLIPMARKET" },
  description: "La plataforma inteligente para encontrar productos, calcular beneficios y hacer crecer tus ventas.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#0A0A0A" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans">
        <ToastProvider>
          <AuthProvider>
            <DemoBanner />
            <Navbar />
            <main className="min-h-[70vh]">{children}</main>
            <Footer />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
