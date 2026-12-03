import { BarChart3, Box, Boxes, Calculator, CreditCard, Crown, Flag, Footprints, Gamepad2, Gem, Heart, Home, Laptop, LayoutDashboard, Megaphone, Package, Receipt, Rocket, Search, Settings, ShieldCheck, Shirt, Store, Tag, TrendingUp, Users, Wallet, Watch } from "lucide-react";
import type { LucideProps } from "lucide-react";

const ICONS: Record<string, React.ComponentType<LucideProps>> = {
  BarChart3,
  Box,
  Boxes,
 
  Calculator,
  CreditCard,
  Crown,
  Flag,
  Footprints,
 
  Gamepad2,
  Gem,
  Heart,
  Home,
  Laptop,
  LayoutDashboard,
  Megaphone,
  Package,
 
  Receipt,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  Shirt,
  Store,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  Watch,
};

export function Icon({ name, ...p }: { name: string } & LucideProps) {
  const C = ICONS[name] ?? Box;
  return <C {...p} />;
}
