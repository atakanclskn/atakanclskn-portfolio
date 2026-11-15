// Profile photo shown in the About section. Hosted on Vercel Blob (CDN, long cache) instead of
// github.com/<user>.png, which redirects to a third-party host on every visit.
// Replace it from the admin panel (Hero > Profile photo); this is only the default.
export const DEFAULT_AVATAR_URL =
  'https://rblurfwacxd92hb1.public.blob.vercel-storage.com/portfolio/projects/atakan-profile-JB9nsXe04F0WwMnJzgQWh8gcvfXC6P.webp';

// The profile saved in Firestore used to point at github.com/<user>.png; treat that (and an empty value)
// as "not set" so the Blob-hosted default is used until a photo is uploaded in the admin.
export const resolveAvatarUrl = (url?: string): string =>
  !url || /^https?:\/\/github\.com\/[^/]+\.png/i.test(url) ? DEFAULT_AVATAR_URL : url;
