import { initials } from "@/lib/faceworld-data";
import { useFwUser } from "@/lib/faceworld-identity";
import { cn } from "@/lib/utils";

export function FwAvatar({
  handle,
  size = 40,
  ring = false,
  className,
  src,
}: {
  handle: string;
  size?: number;
  ring?: boolean;
  className?: string;
  src?: string | null;
}) {
  const user = useFwUser(handle);
  const image = src ?? user.avatarUrl;

  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full", ring && "p-[2px]")}
      style={ring ? { backgroundImage: "var(--gradient-story)" } : undefined}
    >
      {image ? (
        <img
          src={image}
          alt={`${user.name}'s profile picture`}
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
            background: user.tint,
            fontSize: Math.max(11, size * 0.36),
          }}
          aria-hidden="true"
        >
          {initials(user.name)}
        </span>
      )}
    </span>
  );
}
