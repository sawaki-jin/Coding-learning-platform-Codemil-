export type ApiProfileMinimal = {
  displayName?: string | null
  username?: string | null
  avatarFilename?: string | null
  photoURL?: string | null
  level?: number | null
}

/**
 * Resolve avatar image URL with consistent priority.
 * 1) profile.avatarFilename -> "/{filename}"
 * 2) profile.photoURL
 * 3) userPhotoURL (from Firebase)
 * 4) default.png under base URL
 */
export function resolveAvatarUrl(
  profile?: { avatarFilename?: string | null; photoURL?: string | null },
  userPhotoURL?: string | null,
  baseUrl: string = import.meta.env.BASE_URL
): string {
  if (profile?.avatarFilename) return `/${profile.avatarFilename}`
  if (profile?.photoURL) return profile.photoURL
  if (userPhotoURL) return userPhotoURL
  return `${baseUrl}default.png`
}
