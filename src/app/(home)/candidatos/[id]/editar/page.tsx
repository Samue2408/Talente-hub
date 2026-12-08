import { notFound } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import { assertCandidateAccess, requirePageAuth } from "@/lib/auth/auth";
import {
  getCandidateCatalogs,
  getCandidateDetail,
} from "@/lib/db/candidates";
import CandidateForm from "../../candidate-form";

type EditCandidatePageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCandidatePage({
  params,
}: EditCandidatePageProps) {
  const auth = await requirePageAuth();
  const { id: rawId } = await params;
  const candidateId = Number(rawId);

  if (!Number.isSafeInteger(candidateId) || candidateId <= 0) {
    notFound();
  }

  const [candidate, catalogs] = await Promise.all([
    getCandidateDetail(auth, candidateId),
    getCandidateCatalogs(auth),
  ]);

  if (!candidate) {
    notFound();
  }

  assertCandidateAccess(auth, candidate);

  const toOptions = (items: { id: number; nombre: string }[]) =>
    items.map(({ id, nombre }) => ({ value: String(id), label: nombre }));

  return (
    <PageContainer>
      <PageHeader
        title="Editar aspirante"
        description={`${candidate.nombres} ${candidate.apellidos}`}
        actions={
          <ButtonsHub
            href={`/candidatos/${candidate.id}`}
            variant="secondary"
            icon="arrow-left"
          >
            Volver a la ficha
          </ButtonsHub>
        }
      />

      <SurfaceCard
        title="Datos del aspirante"
        description="Corrige la información y guarda los cambios."
        className="max-w-3xl"
      >
        <CandidateForm
          mode="edit"
          candidate={candidate}
          nivelesAcademicos={toOptions(catalogs.nivelesAcademicos)}
          disponibilidades={toOptions(catalogs.disponibilidades)}
          cargos={toOptions(catalogs.cargos)}
          tags={toOptions(catalogs.tags)}
          psicologas={[]}
        />
      </SurfaceCard>
    </PageContainer>
  );
}
