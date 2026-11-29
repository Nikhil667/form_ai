// Hindi (Devanagari) → English letters, tuned for Indian names.
//   "राहुल कुमार" → "Rahul Kumar"     "प्रकाश शर्मा" → "Prakash Sharma"
//
// This is a backup: name fields normally listen in Indian English, which already returns
// English letters. The user always confirms the spelling because names must match the passbook.

const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v", "ळ": "l",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
};

// Consonant + nukta
const NUKTA_CONSONANTS: Record<string, string> = {
  "क": "q", "ख": "kh", "ग": "g", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f", "य": "y",
};

const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऍ": "e", "ऑ": "o",
};

const MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo",
  "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
  "ॅ": "e", "ॉ": "o",
};

const VIRAMA = "्";
const NUKTA = "़";
const ANUSVARA = "ं";
const CHANDRABINDU = "ँ";
const VISARGA = "ः";

type Unit =
  | { kind: "C"; latin: string }
  | { kind: "V"; latin: string; inherent: boolean }
  | { kind: "N" }; // nasal (anusvara / chandrabindu)

function toUnits(word: string): Unit[] {
  const chars = [...word.normalize("NFD")];
  const units: Unit[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      let latin = CONSONANTS[ch];
      if (chars[i + 1] === NUKTA) {
        latin = NUKTA_CONSONANTS[ch] ?? latin;
        i++;
      }
      units.push({ kind: "C", latin });
      const next = chars[i + 1];
      if (next === VIRAMA) {
        i++; // no vowel
      } else if (next && MATRAS[next]) {
        units.push({ kind: "V", latin: MATRAS[next], inherent: false });
        i++;
      } else {
        units.push({ kind: "V", latin: "a", inherent: true });
      }
    } else if (VOWELS[ch]) {
      units.push({ kind: "V", latin: VOWELS[ch], inherent: false });
    } else if (ch === ANUSVARA || ch === CHANDRABINDU) {
      units.push({ kind: "N" });
    } else if (ch === VISARGA) {
      units.push({ kind: "C", latin: "h" });
    } else if (/[A-Za-z]/.test(ch)) {
      units.push({ kind: "C", latin: ch.toLowerCase() });
    }
    // Anything else (stray marks) is skipped.
  }
  return units;
}

/**
 * Schwa deletion: Hindi drops the inherent "a" at the end of words (राम → Ram, not Rama)
 * and in the middle when surrounded by vowel–consonant / consonant–vowel (कमला → Kamla).
 */
function deleteSchwas(units: Unit[]): Unit[] {
  const out = [...units];
  const isV = (u?: Unit) => u?.kind === "V";
  const isC = (u?: Unit) => u?.kind === "C";

  // Final schwa (only if the word has more than one syllable)
  const last = out[out.length - 1];
  const vowelCount = out.filter(isV).length;
  if (last?.kind === "V" && last.inherent && vowelCount > 1) out.pop();

  // Medial schwa: V C [a] C V  →  V C C V
  for (let i = 2; i < out.length - 2; i++) {
    const u = out[i];
    if (u.kind === "V" && u.inherent && isC(out[i - 1]) && isV(out[i - 2]) && isC(out[i + 1]) && isV(out[i + 2])) {
      out.splice(i, 1);
      i++; // don't delete two schwas in a row
    }
  }
  return out;
}

function unitsToLatin(units: Unit[]): string {
  let s = "";
  units.forEach((u, i) => {
    if (u.kind === "N") {
      const next = units[i + 1];
      s += next?.kind === "C" && /^(p|b|bh|m)$/.test(next.latin) ? "m" : "n";
      return;
    }
    let latin = u.latin;
    if (u.kind === "V") {
      const isLast = i === units.length - 1;
      if (latin === "aa") latin = "a"; // Kumar, not Kumaar
      if (isLast && latin === "ee") latin = "i"; // Preeti, Lakshmi
      if (isLast && latin === "oo") latin = "u";
    }
    s += latin;
  });
  return s;
}

const capitalize = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w);

/** Transliterate one or more Devanagari words to English letters, Title Case. */
export function transliterate(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (!/[ऀ-ॿ]/.test(w)) return capitalize(w.toLowerCase());
      // ज्ञ is pronounced "gy" in Hindi (ज्ञान → Gyan)
      const word = w.replace(/ज्ञ/g, "ग्य");
      return capitalize(unitsToLatin(deleteSchwas(toUnits(word))));
    })
    .join(" ");
}
