// Etsy listing tag rules: at most 13 tags, each at most 20 characters.
export const ETSY_MAX_TAGS = 13
export const ETSY_MAX_TAG_LENGTH = 20

/** Normalize keywords into valid Etsy tags (lowercase, trimmed, deduped, ≤20 chars, ≤13). */
export function toEtsyTags(keywords: string[]): { tags: string[]; skipped: string[] } {
  const seen = new Set<string>()
  const tags: string[] = []
  const skipped: string[] = []
  for (const raw of keywords) {
    const k = raw.toLowerCase().replace(/\s+/g, ' ').trim()
    if (!k || seen.has(k)) continue
    seen.add(k)
    if (k.length > ETSY_MAX_TAG_LENGTH) skipped.push(k)
    else if (tags.length < ETSY_MAX_TAGS) tags.push(k)
  }
  return { tags, skipped }
}

/** Copy text to the clipboard; resolves false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
