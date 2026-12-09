type FeedbackBannerProps = {
  tone: "success" | "error" | "info";
  children: string;
};

const toneClassNames = {
  success:
    "border-(--color-success-border) bg-(--color-success-soft) text-(--color-success)",
  error:
    "border-(--color-danger-border) bg-(--color-danger-soft) text-(--color-danger)",
  info: "border-(--border) bg-(--surface-muted) text-(--muted)",
};

export default function FeedbackBanner({ tone, children }: FeedbackBannerProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-[var(--control-radius)] border px-3.5 py-2.5 text-sm ${toneClassNames[tone]}`}
    >
      {children}
    </p>
  );
}
