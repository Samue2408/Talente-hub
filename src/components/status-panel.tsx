import type { ReactNode } from "react";
import IconsByName from "@/components/iconsByName";

type StatusPanelProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: string;
  tone?: "neutral" | "error";
};

export default function StatusPanel({
  title,
  description,
  action,
  icon,
  tone = "neutral",
}: StatusPanelProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex min-h-44 flex-col items-center justify-center gap-2 px-4 py-10 text-center"
    >
      {icon && (
        <span
          aria-hidden="true"
          className={`mb-1 flex size-11 items-center justify-center rounded-full ${
            tone === "error"
              ? "bg-(--color-danger-soft) text-(--color-danger)"
              : "bg-(--brand-soft) text-(--color-tertiary)"
          }`}
        >
          <IconsByName name={icon} size={20} strokeWidth={1.8} />
        </span>
      )}
      <p className={`font-medium ${tone === "error" ? "text-(--color-danger)" : "text-(--foreground)"}`}>
        {title}
      </p>
      {description && <p className="max-w-md text-sm text-(--muted)">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
