"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingBag, Store, MailCheck } from "lucide-react";
import { api } from "@/lib/data";
import { fieldErrors, signUpSchema } from "@/lib/validation";
import { AuthShell } from "@/components/AuthShell";
import { useAuth } from "@/components/AuthProvider";
import { Button, Field, Input, Notice, EmptyState, cn } from "@/components/ui";

export default function RegisterPage() {
  return <Suspense><Register /></Suspense>;
}

function Register() {
  const router = useRouter();
  const { refresh } = useAuth();
  const sp = useSearchParams();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: (sp.get("rol") === "seller" ? "seller" : "buyer") as "buyer" | "seller", terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const plan = sp.get("plan");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = signUpSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    try {
      const { needsConfirmation } = await api.signUp(parsed.data);
      if (needsConfirmation) return setSent(true);
      await refresh();
      router.push(form.role === "seller" ? "/cuenta/tienda?nuevo=1" : plan && plan !== "free" ? `/cuenta/suscripcion?plan=${plan}` : "/cuenta");
    } catch (err) {
      setErrors({ _: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <AuthShell title="Revisa tu email"><EmptyState icon={<MailCheck className="h-5 w-5" />} title="Te hemos enviado un enlace de confirmación" text={`Abre el email enviado a ${form.email} para activar tu cuenta.`} /></AuthShell>;

  return (
    <AuthShell title="Crea tu cuenta" subtitle="Gratis. Sin tarjeta. En menos de un minuto.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors._ && <Notice tone="warn">{errors._}</Notice>}
        <div className="grid grid-cols-2 gap-3">
          {([["buyer", "Quiero comprar", ShoppingBag], ["seller", "Quiero vender", Store]] as const).map(([r, l, I]) => (
            <button key={r} type="button" onClick={() => setForm({ ...form, role: r })} className={cn("flex flex-col items-start gap-3 rounded-3xl border p-4 text-left transition", form.role === r ? "border-ink bg-ink text-white" : "border-neutral-200 hover:border-neutral-400")}>
              <I className={cn("h-5 w-5", form.role === r && "text-lime-400")} />
              <span className="text-sm font-medium">{l}</span>
            </button>
          ))}
        </div>
        <Field label="Nombre completo" error={errors.full_name}><Input autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
        <Field label="Email" error={errors.email}><Input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Contraseña" error={errors.password} hint="Mínimo 8 caracteres, con letras y números."><Input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <label className="flex items-start gap-2.5 text-sm text-neutral-600">
          <input type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} className="mt-0.5 h-4 w-4 accent-ink" />
          <span>Acepto las condiciones de uso y la política de privacidad.</span>
        </label>
        {errors.terms && <p className="text-xs text-red-600">{errors.terms}</p>}
        <Button type="submit" variant="dark" className="w-full" size="lg" loading={busy}>Crear cuenta</Button>
        <p className="text-center text-sm text-neutral-500">¿Ya tienes cuenta? <Link href="/auth/login" className="font-medium text-ink underline">Inicia sesión</Link></p>
      </form>
    </AuthShell>
  );
}
