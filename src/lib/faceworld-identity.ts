import { currentUser, getUser, type User } from "@/lib/faceworld-data";
import { useAuth } from "@/hooks/useAuth";

export type DisplayUser = User & { avatarUrl: string | null; isYou: boolean };

/**
 * Resolves a handle to display info. For the signed-in user we always prefer the
 * real profile record from the database over the demo directory.
 */
export function useFwUser(handle: string): DisplayUser {
  const { profile, avatarUrl } = useAuth();
  const base = getUser(handle);
  const isYou =
    handle === currentUser || (!!profile && handle.toLowerCase() === profile.handle.toLowerCase());

  if (!isYou || !profile) return { ...base, avatarUrl: null, isYou };

  return {
    ...base,
    handle: profile.handle,
    name: profile.display_name,
    bio: profile.bio ?? "",
    avatarUrl,
    isYou: true,
  };
}
