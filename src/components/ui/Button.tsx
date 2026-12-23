import type { ComponentProps } from "react";

export default function Button({
  type = "button",
  className = "",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={`rounded-[var(--radius-input)] bg-primary px-4 py-2 font-semibold text-surface enabled:hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
