"use client";

import IconsByName from "./iconsByName";

interface ButtonProps {
  icon?: string;
  iconPosition?: "left" | "right";
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "tertiary" | "ghost" | "danger";
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export default function ButtonsHub({
  icon,
  iconPosition = "left",
  children,
  onClick,
  variant = "tertiary",
  className = "",
  type = "button",
  disabled = false,
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[var(--color-primary)] text-white border border-[var(--color-primary)] hover:bg-[#0b2d4a]",
    secondary:
      "bg-[var(--color-secondary)] text-white border border-[var(--color-secondary)] hover:bg-[#1a9d70]",
    tertiary:
      "bg-[var(--color-tertiary)] text-white border border-[var(--color-tertiary)] hover:bg-[#016a7a]",
    ghost:
      "bg-transparent text-[var(--color-primary)] border border-[#ECEFEE] hover:bg-[#eaf4f8]",
    danger:
      "bg-transparent text-[#dc2626] border border-[#ECEFEE] hover:bg-[#fee2e2]",
  };

  const renderIcon = icon ? (
    <IconsByName size={18} strokeWidth={3} name={icon} />
  ) : null;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={[
        "font-semibold py-2 px-3.5 flex items-center justify-center gap-2.5 rounded-lg transition-colors duration-200",
        variants[variant],
        className,
      ].join(" ")}
    >
      {iconPosition === "left" && renderIcon}
      {children}
      {iconPosition === "right" && renderIcon}
    </button>
  );
}
