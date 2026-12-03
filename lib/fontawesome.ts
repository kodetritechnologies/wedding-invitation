/**
 * Extracts a safe FontAwesome class string from either an HTML tag
 * (e.g. `<i class="fa-solid fa-house"></i>`) or a raw class list
 * (e.g. `fa-solid fa-house`). Returns null if no `fa-` class is found.
 */
export function extractFontAwesomeClass(input?: string | null): string | null {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  let rawClasses = trimmed;
  const attrMatch = trimmed.match(/class(?:Name)?\s*=\s*["']([^"']+)["']/i);
  if (attrMatch && attrMatch[1]) {
    rawClasses = attrMatch[1];
  } else if (trimmed.startsWith("<")) {
    return null;
  }

  if (!/\bfa-/.test(rawClasses)) return null;

  const safe = rawClasses.replace(/[^a-zA-Z0-9\s_-]/g, " ").replace(/\s+/g, " ").trim();
  return safe || null;
}
