// Turn spoken numbers (Hindi, English, or digits) into values — without AI.
//
// Two different jobs:
//  - parseAmount:        "दो हज़ार पाँच सौ" → 2500        (a quantity)
//  - parseDigitSequence: "चार पाँच छह सात"  → "4567"      (an ID like an account number)

import { simplify, tokenize } from "./normalize";

// Hindi has a unique word for every number from 1 to 99, often with several spellings.
const HINDI_WORDS: Array<[number, ...string[]]> = [
  [0, "शून्य", "ज़ीरो", "जीरो"],
  [1, "एक"],
  [2, "दो"],
  [3, "तीन"],
  [4, "चार"],
  [5, "पाँच", "पांच"],
  [6, "छह", "छः", "छे", "छै"],
  [7, "सात"],
  [8, "आठ"],
  [9, "नौ"],
  [10, "दस"],
  [11, "ग्यारह"],
  [12, "बारह"],
  [13, "तेरह"],
  [14, "चौदह"],
  [15, "पंद्रह", "पन्द्रह"],
  [16, "सोलह"],
  [17, "सत्रह"],
  [18, "अठारह"],
  [19, "उन्नीस"],
  [20, "बीस"],
  [21, "इक्कीस"],
  [22, "बाईस"],
  [23, "तेईस"],
  [24, "चौबीस"],
  [25, "पच्चीस"],
  [26, "छब्बीस"],
  [27, "सत्ताईस"],
  [28, "अट्ठाईस", "अठ्ठाईस", "अठाईस"],
  [29, "उनतीस", "उन्तीस"],
  [30, "तीस"],
  [31, "इकतीस", "इकत्तीस"],
  [32, "बत्तीस"],
  [33, "तैंतीस", "तेंतीस", "तेतीस"],
  [34, "चौंतीस", "चौतीस"],
  [35, "पैंतीस"],
  [36, "छत्तीस"],
  [37, "सैंतीस"],
  [38, "अड़तीस"],
  [39, "उनतालीस", "उनचालीस"],
  [40, "चालीस"],
  [41, "इकतालीस"],
  [42, "बयालीस", "बियालीस"],
  [43, "तैंतालीस", "तिरालीस", "तेंतालीस"],
  [44, "चौवालीस", "चवालीस"],
  [45, "पैंतालीस"],
  [46, "छियालीस"],
  [47, "सैंतालीस"],
  [48, "अड़तालीस"],
  [49, "उनचास"],
  [50, "पचास"],
  [51, "इक्यावन"],
  [52, "बावन"],
  [53, "तिरेपन", "तिरपन"],
  [54, "चौवन"],
  [55, "पचपन"],
  [56, "छप्पन"],
  [57, "सत्तावन"],
  [58, "अट्ठावन", "अठावन"],
  [59, "उनसठ"],
  [60, "साठ"],
  [61, "इकसठ"],
  [62, "बासठ"],
  [63, "तिरसठ", "तिरेसठ"],
  [64, "चौंसठ"],
  [65, "पैंसठ"],
  [66, "छियासठ"],
  [67, "सड़सठ", "सरसठ"],
  [68, "अड़सठ"],
  [69, "उनहत्तर"],
  [70, "सत्तर"],
  [71, "इकहत्तर"],
  [72, "बहत्तर"],
  [73, "तिहत्तर"],
  [74, "चौहत्तर"],
  [75, "पचहत्तर"],
  [76, "छिहत्तर"],
  [77, "सतहत्तर"],
  [78, "अठहत्तर"],
  [79, "उन्यासी", "उनासी"],
  [80, "अस्सी"],
  [81, "इक्यासी"],
  [82, "बयासी"],
  [83, "तिरासी"],
  [84, "चौरासी"],
  [85, "पचासी"],
  [86, "छियासी"],
  [87, "सत्तासी"],
  [88, "अट्ठासी"],
  [89, "नवासी"],
  [90, "नब्बे"],
  [91, "इक्यानबे", "इक्यानवे"],
  [92, "बानबे", "बानवे"],
  [93, "तिरानबे", "तिरानवे"],
  [94, "चौरानबे", "चौरानवे"],
  [95, "पचानबे", "पचानवे", "पंचानवे", "पंचानबे"],
  [96, "छियानबे", "छियानवे"],
  [97, "सत्तानबे", "सत्तानवे"],
  [98, "अट्ठानबे", "अट्ठानवे"],
  [99, "निन्यानबे", "निन्यानवे"],
];

// Many people say digits in English, which Hindi speech recognition writes in Devanagari.
const ENGLISH_IN_DEVANAGARI: Array<[number, ...string[]]> = [
  [0, "ज़ीरो", "जीरो"],
  [1, "वन"],
  [2, "टू"],
  [3, "थ्री"],
  [4, "फोर", "फ़ोर"],
  [5, "फाइव", "फ़ाइव", "फाईव"],
  [6, "सिक्स"],
  [7, "सेवन"],
  [8, "एट", "एइट", "ऐट"],
  [9, "नाइन", "नाईन"],
  [10, "टेन"],
];

const ENGLISH_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const MULTIPLIER_WORDS: Array<[number, ...string[]]> = [
  [100, "सौ", "hundred", "हंड्रेड"],
  [1000, "हज़ार", "हजार", "thousand", "थाउजेंड", "थाउज़ेंड"],
  [100000, "लाख", "lakh", "lakhs", "lac", "lacs"],
  [10000000, "करोड़", "करोड", "crore", "crores"],
];

// "डेढ़ हज़ार" = 1500, "ढाई हज़ार" = 2500
const FRACTION_WORDS: Array<[number, ...string[]]> = [
  [1.5, "डेढ़"],
  [2.5, "ढाई"],
];

// "साढ़े तीन हज़ार" = 3500, "सवा दो सौ" = 225, "पौने चार सौ" = 375
const MODIFIER_WORDS: Array<[number, ...string[]]> = [
  [0.5, "साढ़े", "साढे"],
  [0.25, "सवा"],
  [-0.25, "पौने"],
];

const REPEAT_WORDS: Array<[number, ...string[]]> = [
  [2, "डबल", "double"],
  [3, "ट्रिपल", "triple"],
];

function buildMap(entries: Array<[number, ...string[]]>): Map<string, number> {
  const m = new Map<string, number>();
  for (const [value, ...words] of entries) {
    for (const w of words) m.set(simplify(w), value);
  }
  return m;
}

const NUMBER_WORDS = buildMap([...HINDI_WORDS, ...ENGLISH_IN_DEVANAGARI]);
for (const [w, v] of Object.entries(ENGLISH_WORDS)) NUMBER_WORDS.set(w, v);
const MULTIPLIERS = buildMap(MULTIPLIER_WORDS);
const FRACTIONS = buildMap(FRACTION_WORDS);
const MODIFIERS = buildMap(MODIFIER_WORDS);
const REPEATS = buildMap(REPEAT_WORDS);

/** Value of a single token if it is a number word or numeral, else undefined. */
export function numberValue(token: string): number | undefined {
  if (/^\d+(\.\d+)?$/.test(token)) return Number(token);
  return NUMBER_WORDS.get(token);
}

export function isMultiplier(token: string): boolean {
  return MULTIPLIERS.has(token);
}

/**
 * Parse a spoken quantity using the Indian system.
 *   "दो हज़ार पाँच सौ"  → 2500
 *   "पच्चीस सौ"        → 2500
 *   "ढाई हज़ार"         → 2500
 *   "1 लाख 20 हज़ार"   → 120000
 *   "₹2,500 रुपये"     → 2500
 * Words that are not numbers are ignored. Returns null if no number was found.
 */
export function parseAmount(text: string): number | null {
  return parseAmountTokens(tokenize(text));
}

export function parseAmountTokens(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let pendingModifier = 0;
  let seen = false;

  for (const tok of tokens) {
    const mod = MODIFIERS.get(tok);
    if (mod !== undefined) {
      pendingModifier = mod;
      continue;
    }
    const frac = FRACTIONS.get(tok);
    if (frac !== undefined) {
      current += frac;
      seen = true;
      continue;
    }
    const n = numberValue(tok);
    if (n !== undefined) {
      current += n + pendingModifier;
      pendingModifier = 0;
      seen = true;
      continue;
    }
    const mult = MULTIPLIERS.get(tok);
    if (mult !== undefined) {
      if (mult === 100) {
        current = (current || 1) * 100;
      } else {
        total += (current || 1) * mult;
        current = 0;
      }
      seen = true;
    }
    // Anything else ("रुपये", "जमा", "करने", "हैं") is ignored.
  }

  if (!seen) return null;
  return Math.round((total + current) * 100) / 100;
}

export interface DigitSequenceResult {
  digits: string;
  /** Words we could not interpret (useful for "I didn't understand X") */
  ignored: string[];
}

/**
 * Parse an ID spoken digit by digit (account number, mobile number).
 *   "चार पाँच छह सात"     → "4567"
 *   "4567 8901"           → "45678901"
 *   "डबल चार सात"         → "447"
 *   "पैंतालीस सड़सठ"       → "4567"  (people often read IDs in pairs)
 *   "नाइन एट सेवन"        → "987"
 */
export function parseDigitSequence(text: string): DigitSequenceResult {
  const tokens = tokenize(text);
  let digits = "";
  let lastChunk = "";
  let repeat = 1;
  const ignored: string[] = [];

  for (const tok of tokens) {
    const rep = REPEATS.get(tok);
    if (rep !== undefined) {
      repeat = rep;
      continue;
    }
    if (/^\d+(\.\d+)?$/.test(tok)) {
      const d = tok.replace(".", "");
      lastChunk = repeat > 1 && d.length === 1 ? d.repeat(repeat) : d;
      digits += lastChunk;
      repeat = 1;
      continue;
    }
    const n = NUMBER_WORDS.get(tok);
    if (n !== undefined) {
      const d = String(n);
      lastChunk = repeat > 1 && d.length === 1 ? d.repeat(repeat) : d;
      digits += lastChunk;
      repeat = 1;
      continue;
    }
    const mult = MULTIPLIERS.get(tok);
    if (mult !== undefined && lastChunk) {
      // "नौ सौ" inside a phone number → "900"
      const expanded = String(Number(lastChunk) * mult);
      digits = digits.slice(0, digits.length - lastChunk.length) + expanded;
      lastChunk = expanded;
      continue;
    }
    ignored.push(tok);
  }

  return { digits, ignored };
}
