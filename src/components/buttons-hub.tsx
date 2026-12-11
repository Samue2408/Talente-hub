"use client";

import Link from "next/link";
import IconsByName from "./iconsByName";

interface ButtonProps {
  icon?: string;
  iconPosition?: "left" | "right";
  children?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  download?: boolean | string;
  variant?: "primary" | "secondary" | "tertiary" | "ghost" | "danger" | "success" | "brand";
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  ariaControls?: string;
  title?: string;
}

export default function ButtonsHub({
  icon,
  iconPosition = "left",
  children,
  onClick,
  href,
  download,
  variant = "tertiary",
  className = "",
  type = "button",
  disabled = false,
  ariaLabel,
  ariaExpanded,
  ariaControls,
  title,
}: ButtonProps) {
  const variants = {
    primary:
      "border border-(--brand) bg-(--brand) text-(--brand-ink) hover:border-(--brand-deep) hover:bg-(--brand-deep)",
    secondary:
      "border border-(--border) bg-(--surface) text-(--color-primary) hover:border-(--border-strong) hover:bg-(--brand-soft)",
    tertiary:
      "border border-(--color-tertiary) bg-(--color-tertiary) text-white hover:opacity-90",
    ghost:
      "border border-transparent bg-transparent text-(--color-primary) hover:bg-(--brand-soft)",
    danger:
      "border border-(--color-danger-border) bg-(--color-danger-soft) text-(--color-danger) hover:border-(--color-danger)",
    success:
      "border border-(--color-success-border) bg-(--color-success-soft) text-(--color-success) hover:border-(--color-success)",
    brand:
      "border border-white/20 bg-white/10 text-(--brand-ink) hover:bg-white/20",
  };

  const renderIcon = icon ? (
    <IconsByName size={18} strokeWidth={children ? 2.2 : 2.4} name={icon} aria-hidden="true" />
  ) : null;

  const classes = [
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--control-radius)] px-3.5 py-2 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55",
    children ? "" : "aspect-square px-0",
    variants[variant],
    className,
  ].join(" ");

  const content = (
    <>
      {iconPosition === "left" && renderIcon}
      {children}
      {iconPosition === "right" && renderIcon}
    </>
  );

  if (href) {
    if (download !== undefined) {
      return (
        <a
          href={href}
          download={download === true ? "" : download}
          aria-label={ariaLabel}
          title={title}
          className={classes}
        >
          {content}
        </a>
      );
    }

    return (
      <Link href={href} aria-label={ariaLabel} title={title} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      title={title}
      className={classes}
    >
      {content}
    </button>
  );
}
