"use client";

import { useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import ModalHub from "@/components/modal-hub";
import CandidateCreateForm from "./candidate-create-form";
import type { SelectHubOption } from "@/components/selects-hub";

type CandidateCreateDialogProps = {
  nivelesAcademicos: SelectHubOption[];
  disponibilidades: SelectHubOption[];
  cargos: SelectHubOption[];
  tags: SelectHubOption[];
  psicologas: SelectHubOption[];
  canAssignOwner: boolean;
};

export default function CandidateCreateDialog(props: CandidateCreateDialogProps) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState(false);

  function handleCreated() {
    setOpen(false);
    setNotice(true);
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
      {notice && (
        <div className="max-w-sm">
          <FeedbackBanner tone="success">Aspirante creado.</FeedbackBanner>
        </div>
      )}
      <ButtonsHub variant="primary" icon="user" onClick={() => { setNotice(false); setOpen(true); }}>
        Nuevo aspirante
      </ButtonsHub>
      <ModalHub
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar aspirante"
        description="Completa la información básica del perfil."
        size="lg"
      >
        <CandidateCreateForm {...props} onCreated={handleCreated} />
      </ModalHub>
    </div>
  );
}
