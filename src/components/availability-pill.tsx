import type { ReactNode } from "react";

export type PillTone = "success" | "warning" | "muted";

const toneClasses: Record<PillTone, string> = {
  success:
    "bg-(--color-success-soft) text-(--color-success) ring-(--color-success-border)",
  warning:
    "bg-(--color-warning-soft) text-(--color-warning) ring-(--color-warning-border)",
  muted: "bg-(--surface-muted) text-(--muted) ring-(--border)",
};

export function Pill({
  tone = "muted",
  children,
}: {
  tone?: PillTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export default function AvailabilityPill({ value }: { value: string | null }) {
  if (!value) {
    return <span className="text-(--muted)">—</span>;
  }

  if (value === "Disponible inmediatamente") {
    return <Pill tone="success">{value}</Pill>;
  }

  if (value === "Disponible próximamente") {
    return <Pill tone="warning">{value}</Pill>;
  }

  return <Pill tone="muted">{value}</Pill>;
}
