// Remove the extra words people naturally say around an answer.
//   "मेरा नाम राहुल कुमार है"     → "राहुल कुमार"
//   "my name is Rahul Kumar"      → "Rahul Kumar"

import { simplify, hasDevanagari } from "./normalize";
import { transliterate } from "./transliterate";

const NAME_FILLERS = new Set(
  [
    "मेरा", "मेरी", "मेरे", "नाम", "है", "हैं", "जी", "मैं", "हूं", "हूँ", "का", "की", "के",
    "खाता", "खाते", "धारक", "अकाउंट", "होल्डर", "तो", "वो", "यह", "ये", "बैंक", "ब्रांच", "शाखा",
    "my", "name", "is", "its", "it's", "i", "am", "this", "the", "account", "holder", "sir",
    "madam", "ji", "mera", "naam", "hai", "branch", "bank",
  ].map(simplify),
);

/** Strip filler words; keep the original spelling of the remaining words. */
export function stripFillers(text: string): string {
  return text
    .replace(/[.,!?।"“”]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !NAME_FILLERS.has(simplify(w)))
    .join(" ")
    .trim();
}

/**
 * A spoken name or place → English letters for the form.
 * Indian-English speech recognition already gives Latin text; Hindi text is transliterated.
 */
export function toEnglishName(text: string): string {
  const cleaned = stripFillers(text);
  if (hasDevanagari(cleaned)) return transliterate(cleaned);
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/** Spell a value letter by letter for read-back: "RAHUL" → "R, A, H, U, L" */
export function spellOut(value: string): string {
  return [...value.replace(/\s+/g, "")].join(", ");
}
