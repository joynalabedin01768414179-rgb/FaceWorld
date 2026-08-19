import { initials, tintFor } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Purely presentational avatar. Callers pass real profile data from the
 * database (display name + signed avatar URL) — no demo directory lookups.
 */
export function FwAvatar({
  name,
  src,
  size = 40,
  ring = false,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full", ring && "p-[2px]")}
      style={ring ? { backgroundImage: "var(--gradient-story)" } : undefined}
    >
      {src ? (
        <img
          src={src}
          alt={`${name}'s profile picture`}
          className={cn("rounded-full object-cover", ring && "ring-2 ring-surface", className)}
          style={{ width: size, height: size }}
        />
      ) : (
        <span
          className={cn(
            "grid place-items-center rounded-full font-bold text-primary-foreground",
            ring && "ring-2 ring-surface",
            className,
          )}
          style={{
            width: size,
            height: size,
            background: tintFor(name || "FaceWorld"),
            fontSize: Math.max(11, size * 0.36),
          }}
          aria-hidden="true"
        >
          {initials(name || "FW")}
        </span>
      )}
    </span>
  );
}
