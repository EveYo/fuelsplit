import { avatarColor, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Props {
  id: number;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function PersonAvatar({ id, name, size = "md", className }: Props) {
  const dims =
    size === "sm"
      ? "h-7 w-7 text-[0.65rem]"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-9 w-9 text-xs";
  return (
    <div
      data-testid={`avatar-person-${id}`}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none",
        dims,
        className
      )}
      style={{ backgroundColor: avatarColor(id) }}
      aria-label={name}
    >
      {initials(name)}
    </div>
  );
}
