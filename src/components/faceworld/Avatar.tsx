import { getUser, initials } from "@/lib/faceworld-data";
import { cn } from "@/lib/utils";

export function FwAvatar({
  handle,
  size = 40,
  ring = false,
  className,
}: {
  handle: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const user = getUser(handle);
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full", ring && "p-[2px]")}
      style={ring ? { backgroundImage: "var(--gradient-story)" } : undefined}
    >
      <span
        className={cn(
          "grid place-items-center rounded-full font-bold text-primary-foreground",
          ring && "ring-2 ring-surface",
          className,
        )}
        style={{
          width: size,
          height: size,
          background: user.tint,
          fontSize: Math.max(11, size * 0.36),
        }}
        aria-hidden="true"
      >
        {initials(user.name)}
      </span>
    </span>
  );
}
