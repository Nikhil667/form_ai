// Dates as written on Indian forms: DD/MM/YYYY.

import { simplify, tokenize } from "./normalize";
import { parseAmountTokens } from "./hindiNumbers";

const MONTHS: Array<[number, ...string[]]> = [
  [1, "जनवरी", "january", "jan"],
  [2, "फ़रवरी", "फरवरी", "february", "feb"],
  [3, "मार्च", "march", "mar"],
  [4, "अप्रैल", "अप्रेल", "april", "apr"],
  [5, "मई", "may"],
  [6, "जून", "june", "jun"],
  [7, "जुलाई", "july", "jul"],
  [8, "अगस्त", "august", "aug"],
  [9, "सितंबर", "सितम्बर", "september", "sep", "sept"],
  [10, "अक्टूबर", "अक्तूबर", "october", "oct"],
  [11, "नवंबर", "नवम्बर", "november", "nov"],
  [12, "दिसंबर", "दिसम्बर", "december", "dec"],
];

const MONTH_LOOKUP = new Map<string, number>();
for (const [m, ...names] of MONTHS) for (const n of names) MONTH_LOOKUP.set(simplify(n), m);

const TODAY_WORDS = new Set(["आज", "today", "aaj"].map(simplify));

const pad = (n: number) => String(n).padStart(2, "0");

export function formatDate(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function isRealDate(day: number, month: number, year: number): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false;
  if (month < 1 || month > 12 || day < 1 || year < 1900 || year > 2100) return false;
  const d = new Date(year, month - 1, day);
  return d.getDate() === day && d.getMonth() === month - 1;
}

/**
 * Understand a spoken or typed date. Returns "DD/MM/YYYY" or null.
 *   "आज"                       → today
 *   "29/11/2026", "29-11-26"   → 29/11/2026
 *   "29 नवंबर", "उनतीस नवंबर दो हज़ार छब्बीस" → 29/11/2026
 */
export function parseSpokenDate(text: string, today: Date = new Date()): string | null {
  const raw = simplify(text);

  // Numeric: 29/11/2026, 29-11-2026, 29.11.26
  const m = raw.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{2,4})/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    return isRealDate(day, month, year) ? `${pad(day)}/${pad(month)}/${year}` : null;
  }

  const tokens = tokenize(text);
  if (tokens.some((t) => TODAY_WORDS.has(t))) return formatDate(today);

  // Spoken: "<day> <month> [<year>]"
  const monthIndex = tokens.findIndex((t) => MONTH_LOOKUP.has(t));
  if (monthIndex === -1) return null;
  const month = MONTH_LOOKUP.get(tokens[monthIndex])!;
  const day = parseAmountTokens(tokens.slice(0, monthIndex));
  let year = parseAmountTokens(tokens.slice(monthIndex + 1)) ?? today.getFullYear();
  if (year < 100) year += 2000;
  if (day === null) return null;
  return isRealDate(day, month, year) ? `${pad(day)}/${pad(month)}/${year}` : null;
}
