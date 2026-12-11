
import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export default function Input({
  label,
  error,
  className = "",
  id,
  ...props
}: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="mb-2 block text-sm font-medium text-[#344054]"
        >
          {label}
        </label>
      )}

      <input
        id={id}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#172033] outline-none transition-all duration-200 placeholder:text-[#98a2b3] focus:border-[#496ddb] focus:ring-4 focus:ring-[#496ddb]/10 disabled:cursor-not-allowed disabled:bg-[#f4f6f9] ${
          error ? "border-[#d9535f]" : "border-[#e2e6ed]"
        } ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />

      {error && (
        <p className="mt-1.5 text-xs text-[#d9535f]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
