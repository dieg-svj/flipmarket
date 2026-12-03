"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/data";
import { isDemoMode } from "@/lib/config";
import { fieldErrors, signInSchema } from "@/lib/validation";
import { AuthShell } from "@/components/AuthShell";
import { useAuth } from "@/components/AuthProvider";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}

function Login() {
  const router = useRouter();
  const { refresh } = useAuth();
  const sp = useSearchParams();
  const next = sp.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/cuenta";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    try {
      await api.signIn(parsed.data.email, parsed.data.password);
      await refresh();
      router.push(safeNext);
    } catch (err) {
      setErrors({ _: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Bienvenido de nuevo" subtitle="Inicia sesión para gestionar tu tienda y tus herramientas.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors._ && <Notice tone="warn">{errors._}</Notice>}
        <Field label="Email" error={errors.email}><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Contraseña" error={errors.password}><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <div className="flex justify-end"><Link href="/auth/recuperar" className="text-sm text-neutral-500 hover:text-ink">¿Has olvidado tu contraseña?</Link></div>
        <Button type="submit" variant="dark" className="w-full" size="lg" loading={busy}>Iniciar sesión</Button>
        <p className="text-center text-sm text-neutral-500">¿No tienes cuenta? <Link href="/auth/registro" className="font-medium text-ink underline">Regístrate</Link></p>
      </form>
      {isDemoMode && (
        <div className="mt-8 rounded-3xl border border-dashed border-neutral-300 p-5">
          <p className="text-sm font-semibold">Cuentas de demostración</p>
          <p className="mb-3 text-xs text-neutral-500">Contraseña para todas: <code>demo1234</code></p>
          <div className="grid gap-2">
            {[["vendedor@flipmarket.demo", "Vendedor · plan Pro"], ["comprador@flipmarket.demo", "Comprador · plan Free"], ["admin@flipmarket.demo", "Administrador"]].map(([e, l]) => (
              <button key={e} type="button" onClick={() => { setEmail(e); setPassword("demo1234"); }} className="flex items-center justify-between rounded-2xl bg-neutral-50 px-4 py-2.5 text-left text-sm hover:bg-neutral-100">
                <span className="font-mono text-xs">{e}</span><span className="text-xs text-neutral-500">{l}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
