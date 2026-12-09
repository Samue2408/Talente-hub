import type { Metadata } from "next";
import ButtonsHub from "@/components/buttons-hub";
import IconsByName from "@/components/iconsByName";
import PageContainer from "@/components/page-container";

export const metadata: Metadata = {
  title: "Página no encontrada · TalentHub",
};

export default function HomeNotFound() {
  return (
    <PageContainer>
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="ui-panel w-full max-w-xl p-8 text-center sm:p-10">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-(--brand-soft) text-(--color-tertiary)">
            <IconsByName name="search" size={26} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <p className="mt-5 text-sm font-medium text-(--color-tertiary)">
            Error 404
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-(--color-primary) sm:text-3xl">
            No encontramos esta página
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-(--muted)">
            El enlace puede estar roto o el recurso ya no está disponible para tu
            cuenta. Vuelve al resumen para continuar.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <ButtonsHub href="/dashboard" variant="primary" icon="house">
              Ir al dashboard
            </ButtonsHub>
            <ButtonsHub href="/candidatos" variant="secondary" icon="book-user">
              Ver aspirantes
            </ButtonsHub>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
