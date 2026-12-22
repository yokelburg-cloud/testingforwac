"use client";

/** Share through the phone's own sheet, or copy where there isn't one. */
export async function shareText(text: string, url?: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) {
      await navigator.share(url ? { text, url } : { text });
      return "shared";
    }
    await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
    return "copied";
  } catch {
    return "failed";
  }
}
