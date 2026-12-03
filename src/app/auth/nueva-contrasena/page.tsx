"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/data";
import { passwordSchema } from "@/lib/validation";
import { AuthShell } from "@/components/AuthShell";
import { Button, Field, Input, Notice, useToast } from "@/components/ui";

export default function NewPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthShell title="Nueva contraseña" subtitle="Elige una contraseña segura.">
      <form className="space-y-4" noValidate onSubmit={async (e) => {
        e.preventDefault();
        const p = passwordSchema.safeParse(a);
        if (!p.success) return setErr(p.error.issues[0].message);
        if (a !== b) return setErr("Las contraseñas no coinciden");
        setBusy(true); setErr(null);
        try { await api.updatePassword(a); toast("Contraseña actualizada"); router.push("/cuenta"); }
        catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
      }}>
        {err && <Notice tone="warn">{err}</Notice>}
        <Field label="Nueva contraseña"><Input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></Field>
        <Field label="Repite la contraseña"><Input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></Field>
        <Button type="submit" variant="dark" size="lg" className="w-full" loading={busy}>Guardar</Button>
      </form>
    </AuthShell>
  );
}
