
import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
};

export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[#496ddb] text-white shadow-[0_4px_0_#304fa8] hover:bg-[#385ac5]",
    secondary:
      "bg-white text-[#172033] border border-[#e2e6ed] shadow-[0_3px_0_#d7dce5] hover:bg-[#f4f6f9]",
    danger:
      "bg-[#d9535f] text-white shadow-[0_4px_0_#ad3945] hover:bg-[#c74350]",
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
