import IconsByName from "@/components/iconsByName";

type MetricCardProps = {
  title: string;
  value: string;
  description: string;
  icon: string;
  tone?: "primary" | "secondary" | "tertiary" | "warning";
};

const toneClasses = {
  primary: "text-(--color-primary)",
  secondary: "text-(--color-secondary)",
  tertiary: "text-(--color-tertiary)",
  warning: "text-(--color-warning)",
};

const iconToneClasses = {
  primary: "bg-(--brand-soft) text-(--color-tertiary)",
  secondary: "bg-(--color-success-soft) text-(--color-success)",
  tertiary: "bg-(--brand-soft) text-(--color-tertiary)",
  warning: "bg-(--color-warning-soft) text-(--color-warning)",
};

export default function MetricCard({
  title,
  value,
  description,
  icon,
  tone = "primary",
}: MetricCardProps) {
  return (
    <section className="ui-panel flex h-full flex-col gap-6 p-5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-9 shrink-0 items-center justify-center rounded-full ${iconToneClasses[tone]}`}
        >
          <IconsByName name={icon} size={17} strokeWidth={2} />
        </span>
        <h2 className="text-sm font-semibold text-(--muted)">{title}</h2>
      </div>
      <div>
        <p className={`text-5xl font-semibold leading-none tracking-tight tabular-nums ${toneClasses[tone]}`}>
          {value}
        </p>
        <p className="mt-3 text-sm text-(--muted)">{description}</p>
      </div>
    </section>
  );
}
