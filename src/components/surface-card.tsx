import type { ReactNode } from "react";

type SurfaceCardProps = {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  padded?: boolean;
};

export default function SurfaceCard({
  title,
  description,
  action,
  children,
  className = "",
  contentClassName = "",
  padded = true,
}: SurfaceCardProps) {
  return (
    <section className={`ui-panel ${className}`}>
      {(title || description || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-(--border) px-4 py-4 sm:px-5">
          <div className="min-w-0 space-y-1">
            {title && <h2 className="text-base font-semibold text-(--color-primary) sm:text-lg">{title}</h2>}
            {description && <p className="text-sm text-(--muted)">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={`${padded ? "p-4 sm:p-5" : ""} ${contentClassName}`}>{children}</div>
    </section>
  );
}
