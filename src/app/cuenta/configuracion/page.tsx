"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/data";
import { useAuth } from "@/components/AuthProvider";
import { passwordSchema } from "@/lib/validation";
import { date } from "@/lib/format";
import { isDemoMode } from "@/lib/config";
import { PageTitle } from "@/components/DashboardShell";
import { Badge, Button, Card, Field, Input, Notice, useToast } from "@/components/ui";

const ROLE_LABEL = { buyer: "Comprador", seller: "Vendedor", admin: "Administrador" };

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { if (user) setName(user.full_name); }, [user]);
  if (!user) return null;

  return (
    <div className="max-w-2xl">
      <PageTitle title="Configuración" subtitle="Datos de tu cuenta y seguridad." />
      <Card className="space-y-4 p-6">
        <h2 className="font-semibold">Perfil</h2>
        <div className="flex flex-wrap gap-2 text-sm"><Badge tone="dark">{ROLE_LABEL[user.role]}</Badge><Badge>Miembro desde {date(user.created_at)}</Badge></div>
        <Field label="Email"><Input value={user.email} disabled /></Field>
        <Field label="Nombre"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
        <Button variant="dark" loading={busy === "p"} onClick={async () => {
          if (name.trim().length < 2) return toast("Nombre demasiado corto", "error");
          setBusy("p");
          try { await api.updateProfile({ full_name: name.trim() }); await refresh(); toast("Perfil actualizado"); } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(null); }
        }}>Guardar perfil</Button>
      </Card>
      <Card className="mt-6 space-y-4 p-6">
        <h2 className="font-semibold">Cambiar contraseña</h2>
        <Field label="Nueva contraseña" hint="Mínimo 8 caracteres, letras y números."><Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Button variant="outline" loading={busy === "pw"} onClick={async () => {
          const p = passwordSchema.safeParse(pw);
          if (!p.success) return toast(p.error.issues[0].message, "error");
          setBusy("pw");
          try { await api.updatePassword(pw); setPw(""); toast("Contraseña actualizada"); } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(null); }
        }}>Actualizar contraseña</Button>
      </Card>
      <Card className="mt-6 p-6">
        <h2 className="font-semibold">Privacidad</h2>
        <p className="mt-2 text-sm text-neutral-600">Tus costes de compra, notas, estadísticas, favoritos, solicitudes y pagos son privados: solo tú (y el equipo de administración para moderación) podéis verlos. Tu email nunca se muestra en tu tienda pública.</p>
        {isDemoMode && <Notice tone="warn" className="mt-4">Modo demo: los datos se guardan en el almacenamiento local de este navegador, no en un servidor seguro.</Notice>}
      </Card>
    </div>
  );
}
