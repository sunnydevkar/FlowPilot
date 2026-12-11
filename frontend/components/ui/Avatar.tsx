
type AvatarProps = {
  name: string;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

export default function Avatar({
  name,
  size = "md",
}: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div
      aria-label={name}
      title={name}
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#e8edfb] font-semibold text-[#385ac5] ring-2 ring-white ${sizes[size]}`}
    >
      {initials || "U"}
    </div>
  );
}
