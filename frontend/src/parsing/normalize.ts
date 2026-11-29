// Text normalisation shared by all parsers.
//
// Speech recognition is inconsistent with Hindi spelling: the same word can come back
// as "हज़ार" or "हजार", "पाँच" or "पांच", "२५००" or "2500". We flatten these
// differences before matching words, so every lookup table needs only one spelling.

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** "२५००" → "2500" */
export function toAsciiDigits(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
}

/**
 * Flatten spelling variants for matching:
 * - ASCII digits
 * - remove nukta (ज़ → ज, ड़ → ड, फ़ → फ)
 * - chandrabindu → anusvara (पाँच → पांच)
 * - lower-case Latin
 */
export function simplify(s: string): string {
  return toAsciiDigits(s.normalize("NFD"))
    .replace(/़/g, "") // nukta
    .replace(/ँ/g, "ं") // chandrabindu → anusvara
    .normalize("NFC")
    .toLowerCase();
}

/**
 * Split text into simplified word tokens.
 * - "2,500" and "1,20,000" become one number token
 * - "2500रुपये" is split into "2500" and "रुपये"
 * - punctuation (including the Hindi danda "।") is dropped
 */
export function tokenize(s: string): string[] {
  let t = simplify(s);
  t = t.replace(/(\d),(?=\d)/g, "$1");
  t = t.replace(/(\d)(?=[^\d\s.,])/g, "$1 ").replace(/([^\d\s.,])(?=\d)/g, "$1 ");
  return t
    .split(/[\s,;:!?।॥|/\\\-–—()[\]{}"'“”‘’₹*#]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

/** True if the text contains any Devanagari letters. */
export function hasDevanagari(s: string): boolean {
  return /[ऀ-ॿ]/.test(s);
}
