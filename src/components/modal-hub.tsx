"use client";

import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import ButtonsHub from "@/components/buttons-hub";

let activeDialog: HTMLDialogElement | null = null;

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
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!open) {
      if (activeDialog === dialog) activeDialog = null;
      if (dialog.open) dialog.close();
      return;
    }

    if (activeDialog && activeDialog !== dialog && activeDialog.open) {
      onCloseRef.current();
      return;
    }

    if (!dialog.open) dialog.showModal();
    activeDialog = dialog;

    return () => {
      if (activeDialog === dialog) activeDialog = null;
      if (dialog.open) dialog.close();
    };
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
      className={`m-auto open:flex open:flex-col max-h-[80dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-[var(--radius-panel)] border border-(--border) bg-(--surface) p-0 text-(--foreground) shadow-2xl backdrop:bg-(--foreground)/40 backdrop:backdrop-blur-[2px] ${size === "lg" ? "max-w-3xl" : "max-w-xl"}`}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-(--border) px-4 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 id={titleId} className="text-lg font-semibold text-(--color-primary) sm:text-xl">
            {title}
          </h2>
          {description && <p className="text-sm text-(--muted)">{description}</p>}
        </div>
        <ButtonsHub variant="ghost" icon="close" ariaLabel="Cerrar" onClick={onClose} className="-mr-1 shrink-0" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
    </dialog>
  );
}
