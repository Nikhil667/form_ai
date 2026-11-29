// Cash breakdown ("denominations") on a deposit slip: which notes, how many of each.
//   "500 के 4 नोट और 100 के 5 नोट"  → { 500: 4, 100: 5 }  → total 2500

import { simplify, tokenize } from "./normalize";
import { parseAmountTokens } from "./hindiNumbers";

/** Notes accepted at bank branches, largest first. */
export const NOTE_VALUES = [500, 200, 100, 50, 20, 10, 5] as const;
export type Denominations = Partial<Record<number, number>>;

/**
 * ₹2000 notes are withdrawn from circulation and can no longer be deposited at
 * regular branches. We still recognise them, so we can say so clearly.
 */
export const WITHDRAWN_NOTES = [2000] as const;

const NOTE_SET = new Set<number>([...NOTE_VALUES, ...WITHDRAWN_NOTES]);

// "500 के 4" — denomination comes first (Hindi)
const OF_WORDS = new Set(["के", "का", "की"].map(simplify));
// "4 notes of 500" — count comes first (English): the reverse of Hindi "के"
const OF_EN_WORDS = new Set(["of"]);
// "500 x 4", "500 गुणा 4" — either order
const TIMES_WORDS = new Set(["x", "×", "गुणा", "into", "times"].map(simplify));
// "चार पाँच सौ वाले" — count, then denomination
const WALE_WORDS = new Set(["वाले", "वाला", "वाली", "wale", "wala"].map(simplify));
const CHUNK_SPLIT = new Set(["और", "aur", "and", "तथा", "फिर", "plus", "प्लस"].map(simplify));

export interface DenominationResult {
  notes: Denominations;
  /** Parts of the sentence we could not understand */
  unparsed: string[];
  /** Withdrawn notes mentioned (e.g. ₹2000) — not added to the total */
  withdrawn: number[];
}

function isCount(n: number | null): n is number {
  return n !== null && Number.isInteger(n) && n > 0 && n <= 10_000;
}

function pair(denom: number | null, count: number | null): [number, number] | null {
  if (denom !== null && NOTE_SET.has(denom) && isCount(count)) return [denom, count];
  return null;
}

/** Try every split point of the tokens: one side a note value, the other a count. */
function splitSearch(tokens: string[], denomFirst: boolean): [number, number] | null {
  for (let i = 1; i < tokens.length; i++) {
    const left = parseAmountTokens(tokens.slice(0, i));
    const right = parseAmountTokens(tokens.slice(i));
    const p = denomFirst ? pair(left, right) ?? pair(right, left) : pair(right, left) ?? pair(left, right);
    if (p) return p;
  }
  return null;
}

function parseChunk(tokens: string[]): [number, number] | null {
  const ofEnIdx = tokens.findIndex((t) => OF_EN_WORDS.has(t));
  if (ofEnIdx > 0) {
    const left = parseAmountTokens(tokens.slice(0, ofEnIdx)); // count
    const right = parseAmountTokens(tokens.slice(ofEnIdx + 1)); // note
    return pair(right, left) ?? pair(left, right);
  }
  const ofIdx = tokens.findIndex((t) => OF_WORDS.has(t));
  if (ofIdx > 0) {
    const left = parseAmountTokens(tokens.slice(0, ofIdx));
    const right = parseAmountTokens(tokens.slice(ofIdx + 1));
    return pair(left, right) ?? pair(right, left);
  }
  const timesIdx = tokens.findIndex((t) => TIMES_WORDS.has(t));
  if (timesIdx > 0) {
    const left = parseAmountTokens(tokens.slice(0, timesIdx));
    const right = parseAmountTokens(tokens.slice(timesIdx + 1));
    return pair(left, right) ?? pair(right, left);
  }
  const waleIdx = tokens.findIndex((t) => WALE_WORDS.has(t));
  if (waleIdx > 0) {
    const before = tokens.slice(0, waleIdx);
    const after = tokens.slice(waleIdx + 1);
    // "500 वाले 4" or "चार पाँच सौ वाले"
    const direct = pair(parseAmountTokens(before), parseAmountTokens(after));
    return direct ?? splitSearch(before, false);
  }
  return splitSearch(tokens, true);
}

export function parseDenominations(text: string): DenominationResult {
  const notes: Denominations = {};
  const unparsed: string[] = [];
  const withdrawn: number[] = [];
  const withdrawnSet = new Set<number>(WITHDRAWN_NOTES);

  // Split into "500 के 4 नोट" | "100 के 5 नोट" — on "और"/"and", and on ", " / "।" / ";"
  // (a comma with a space after it; "1,000" stays one number).
  const chunks: string[][] = [];
  for (const part of text.split(/[;।\n]|,\s+/)) {
    chunks.push([]);
    for (const tok of tokenize(part)) {
      if (CHUNK_SPLIT.has(tok)) chunks.push([]);
      else chunks[chunks.length - 1].push(tok);
    }
  }

  for (const chunk of chunks) {
    if (chunk.length === 0) continue;
    const p = parseChunk(chunk);
    if (p && withdrawnSet.has(p[0])) {
      withdrawn.push(p[0]);
    } else if (p) {
      const [denom, count] = p;
      notes[denom] = (notes[denom] ?? 0) + count;
    } else {
      unparsed.push(chunk.join(" "));
    }
  }
  return { notes, unparsed, withdrawn };
}

export function denominationTotal(notes: Denominations): number {
  let total = 0;
  for (const [denom, count] of Object.entries(notes)) total += Number(denom) * (count ?? 0);
  return total;
}
