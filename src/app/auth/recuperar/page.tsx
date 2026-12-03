"use client";
import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { api } from "@/lib/data";
import { emailSchema } from "@/lib/validation";
import { isDemoMode } from "@/lib/config";
import { AuthShell } from "@/components/AuthShell";
import { Button, EmptyState, Field, Input, Notice, PendingConfig } from "@/components/ui";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = emailSchema.safeParse(email);
    if (!p.success) return setErr(p.error.issues[0].message);
    setBusy(true); setErr(null);
    try { await api.requestPasswordReset(p.data); setSent(true); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <AuthShell title="Recuperar contraseña" subtitle="Te enviaremos un enlace para crear una nueva.">
      {sent ? (
        <EmptyState icon={<MailCheck className="h-5 w-5" />} title="Revisa tu bandeja de entrada" text="Si existe una cuenta con ese email, recibirás un enlace en unos minutos." />
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {isDemoMode && <PendingConfig service="Emails de recuperación (Supabase Auth)" envVars={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]}>En modo demo no se envían emails.</PendingConfig>}
          {err && <Notice tone="warn">{err}</Notice>}
          <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Button type="submit" variant="dark" size="lg" className="w-full" loading={busy}>Enviar enlace</Button>
          <p className="text-center text-sm"><Link href="/auth/login" className="text-neutral-500 hover:text-ink">Volver a iniciar sesión</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
