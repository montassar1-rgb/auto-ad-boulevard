const PUBLISHED_SITE = "https://auto-ad-boulevard.lovable.app";

/** Catalogue images are stored as site-relative paths; the phone needs a full address. */
export function absoluteImage(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https:\/\//.test(path)) return path;
  if (!path.startsWith("/")) return null;
  const base = (process.env["LOVABLE_SITE_URL"] ?? PUBLISHED_SITE).replace(/\/$/, "");
  return base + path;
}

export function absoluteImages(paths: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  for (const p of paths) {
    const url = absoluteImage(p);
    if (url) seen.add(url);
  }
  return [...seen];
}

export function isActive(until: string | null): boolean {
  return until !== null && Date.parse(until) > Date.now();
}
