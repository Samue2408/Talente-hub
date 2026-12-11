"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import ButtonsHub from "@/components/buttons-hub";

type ModalHubProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "md" | "lg";
};

export default function ModalHub({
  open,
  title,
  description,
  onClose,
  children,
  size = "md",
}: ModalHubProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-[var(--radius-panel)] border border-(--border) bg-(--surface) p-0 text-(--foreground) shadow-2xl backdrop:bg-(--foreground)/40 backdrop:backdrop-blur-[2px] ${size === "lg" ? "max-w-3xl" : "max-w-xl"}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-(--border) px-4 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 id={titleId} className="text-lg font-semibold text-(--color-primary) sm:text-xl">
            {title}
          </h2>
          {description && <p className="text-sm text-(--muted)">{description}</p>}
        </div>
        <ButtonsHub variant="ghost" icon="close" ariaLabel="Cerrar" onClick={onClose} className="-mr-1 shrink-0" />
      </div>
      <div className="max-h-[calc(90dvh-5.5rem)] overflow-y-auto p-4 sm:p-6">{children}</div>
    </dialog>
  );
}
