
import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  hoverEffect?: boolean;
};

export default function Card({
  children,
  hoverEffect = true,
  className = "",
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-[0_2px_8px_rgba(23,32,51,0.04)] transition-all duration-200 ${
        hoverEffect
          ? "hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(23,32,51,0.09)]"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
