import type { Metadata } from "next";
import Image from "next/image";
import IconsByName from "@/components/iconsByName";
import SurfaceCard from "@/components/surface-card";
import { getPublicCatalogs } from "@/lib/db/candidates";
import { getInvitationForm } from "@/lib/db/invitations";
import InvitationForm from "./invitation-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Actualiza tus datos | Talent Hub",
  robots: { index: false, follow: false },
};

const unavailableCopy = {
  not_found: {
    title: "Enlace no válido",
    description:
      "Este enlace de invitación no existe. Verifica que lo hayas abierto completo o solicita uno nuevo a tu psicóloga.",
  },
  used: {
    title: "Enlace ya utilizado",
    description:
      "Este enlace ya se usó para actualizar los datos. Si necesitas otro cambio, solicita un nuevo enlace.",
  },
  revoked: {
    title: "Enlace revocado",
    description:
      "La psicóloga revocó este enlace. Solicita uno nuevo si necesitas actualizar tu información.",
  },
  expired: {
    title: "Enlace vencido",
    description:
      "Este enlace superó su fecha de vigencia. Solicita uno nuevo para actualizar tus datos.",
  },
} as const;

type InvitationPageProps = {
  params: Promise<{ token: string }>;
};

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { token } = await params;
  const [lookup, catalogs] = await Promise.all([
    getInvitationForm(token),
    getPublicCatalogs(),
  ]);

  const toOptions = (items: { id: number; nombre: string }[]) =>
    items.map(({ id, nombre }) => ({ value: String(id), label: nombre }));

  return (
    <main className="min-h-dvh bg-(--background) px-5 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-8 flex justify-center">
          <Image
            loading="eager"
            className="h-auto w-36 dark:hidden"
            width={497}
            height={222}
            src="/logo.png"
            alt="Talent Hub"
          />
          <Image
            loading="eager"
            className="hidden h-auto w-36 dark:block"
            width={180}
            height={80}
            src="/logo_blanco.png"
            alt="Talent Hub"
          />
        </div>

        {lookup.status === "ok" ? (
          <>
            <header className="mb-5 space-y-2 text-center">
              <h1 className="text-2xl font-semibold text-(--color-primary)">
                Actualiza tus datos
              </h1>
              <p className="text-sm text-(--muted)">
                Hola, {lookup.candidate.nombres}. Revisa y actualiza tu
                información de contacto y perfil.
              </p>
            </header>

            <SurfaceCard>
              <InvitationForm
                token={token}
                candidate={lookup.candidate}
                nivelesAcademicos={toOptions(catalogs.nivelesAcademicos)}
                disponibilidades={toOptions(catalogs.disponibilidades)}
                cargos={toOptions(catalogs.cargos)}
                tags={toOptions(catalogs.tags)}
              />
            </SurfaceCard>
          </>
        ) : (
          <SurfaceCard>
            <div className="flex flex-col items-center py-4 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-(--surface-muted) text-(--muted)">
                <IconsByName name="file-clock" size={24} aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-xl font-semibold text-(--color-primary)">
                {unavailableCopy[lookup.status].title}
              </h1>
              <p className="mt-2 max-w-md text-sm text-(--muted)">
                {unavailableCopy[lookup.status].description}
              </p>
            </div>
          </SurfaceCard>
        )}

        <p className="mt-6 text-center text-xs text-(--muted)">
          Enlace privado de Talent Hub. No lo compartas con otras personas.
        </p>
      </div>
    </main>
  );
}
