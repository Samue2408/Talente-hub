import type { Metadata } from "next";
import Image from "next/image";
import ButtonsHub from "@/components/buttons-hub";

export const metadata: Metadata = {
  title: "Página no encontrada · TalentHub",
};

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-(--background) px-4 py-10">
      <div className="ui-panel w-full max-w-lg p-8 text-center sm:p-10">
        <Image
          src="/logo.png"
          alt="Talent(e) Hub"
          width={170}
          height={48}
          priority
          className="mx-auto h-10 w-auto"
        />
        <p className="mt-7 text-sm font-medium text-(--color-tertiary)">
          Error 404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-(--color-primary) sm:text-3xl">
          No encontramos esta página
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-(--muted)">
          La dirección que abriste no existe, cambió de lugar o el recurso ya no
          está disponible.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonsHub href="/dashboard" variant="primary" icon="house">
            Ir al dashboard
          </ButtonsHub>
          <ButtonsHub href="/login" variant="secondary" icon="lock">
            Iniciar sesión
          </ButtonsHub>
        </div>
      </div>
    </main>
  );
}
