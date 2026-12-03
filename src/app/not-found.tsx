import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
      <p className="font-mono text-7xl font-semibold tracking-tight">4<span className="text-lime-500">0</span>4</p>
      <h1 className="mt-4 text-2xl font-semibold">Esta página no existe</h1>
      <p className="mt-2 text-neutral-500">Puede que el enlace esté roto o que el contenido se haya retirado.</p>
      <ButtonLink href="/" variant="dark" className="mt-8">Volver al inicio</ButtonLink>
    </div>
  );
}
