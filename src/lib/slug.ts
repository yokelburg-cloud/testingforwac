/** The film's own page from any letterboxd.com film or diary address. */
export function filmPageFromUrl(url: string | undefined | null): string | null {
  const match = url?.match(/letterboxd\.com\/(?:[^/]+\/)?film\/([^/?#]+)/i);
  return match ? `https://letterboxd.com/film/${match[1].toLowerCase()}/` : null;
}

/**
 * Stable key for a film, from its title and year.
 *
 * The export ZIP links films as boxd.it short links while the public feed uses
 * full addresses, so keying on the address made one film look like two.
 */
export function deriveSlug(title: string, year?: number | null): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Titles with no Latin letters would otherwise all collapse to one key.
  const safe = base || encodeURIComponent(title.trim()).replace(/%/g, "").toLowerCase() || "film";
  return year ? `${safe}-${year}` : safe;
}

export const normTitle = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .replace(/[^\p{L}\p{N}]/gu, "");
