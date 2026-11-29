// Checks for critical fields. Every failure carries a reason in simple Hindi and English,
// so the app can say exactly what went wrong instead of a generic "try again".

import { tokenize } from "./normalize";
import { numberValue } from "./hindiNumbers";
import { formatINR } from "./amountToWords";

export type Check<T = string> = { ok: true; value: T } | { ok: false; reasonHi: string; reasonEn: string };

const fail = (reasonHi: string, reasonEn: string) => ({ ok: false as const, reasonHi, reasonEn });

/** Indian mobile: 10 digits starting 6–9. Accepts +91 / 0 prefixes. */
export function validateMobile(digits: string): Check {
  let d = digits;
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 0) return fail("मुझे कोई नंबर सुनाई नहीं दिया।", "I didn't hear a number.");
  if (d.length !== 10) {
    return fail(
      `मुझे ${d.length} अंक मिले। मोबाइल नंबर में 10 अंक होते हैं।`,
      `I got ${d.length} digits. A mobile number has 10 digits.`,
    );
  }
  if (!/^[6-9]/.test(d)) {
    return fail("मोबाइल नंबर 6, 7, 8 या 9 से शुरू होता है।", "A mobile number starts with 6, 7, 8 or 9.");
  }
  return { ok: true, value: d };
}

/** Indian bank account numbers are 9 to 18 digits long. */
export function validateAccountNumber(digits: string): Check {
  if (digits.length === 0) return fail("मुझे कोई नंबर सुनाई नहीं दिया।", "I didn't hear a number.");
  if (digits.length < 9 || digits.length > 18) {
    return fail(
      `मुझे ${digits.length} अंक मिले। खाता नंबर में आमतौर पर 9 से 18 अंक होते हैं। पासबुक देखकर फिर से बोलिए।`,
      `I got ${digits.length} digits. An account number usually has 9 to 18 digits. Check your passbook and say it again.`,
    );
  }
  return { ok: true, value: digits };
}

/** Deposit amount: whole rupees, more than zero. */
export function validateAmount(amount: number | null): Check<number> {
  if (amount === null) return fail("मुझे रक़म समझ नहीं आई।", "I didn't understand the amount.");
  if (amount <= 0) return fail("रक़म शून्य से ज़्यादा होनी चाहिए।", "The amount must be more than zero.");
  if (!Number.isInteger(amount)) {
    return fail("कृपया पूरे रुपये बताइए, पैसे नहीं।", "Please say whole rupees, without paise.");
  }
  if (amount > 10_00_00_000) {
    return fail(
      `₹${formatINR(amount)} बहुत बड़ी रक़म है। कृपया फिर से बोलिए।`,
      `₹${formatINR(amount)} is a very large amount. Please say it again.`,
    );
  }
  return { ok: true, value: amount };
}

/** PAN is needed for cash deposits of ₹50,000 or more. */
export const PAN_REQUIRED_FROM = 50_000;

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/**
 * Build a PAN from speech: "a b c d e 1 2 3 4 f", "ABCDE 1234 F", "abcde one two three four f".
 */
export function parsePan(text: string): string {
  let out = "";
  for (const tok of tokenize(text)) {
    const spokenDigit = /^[a-z]{3,}$/.test(tok) ? numberValue(tok) : undefined;
    if (spokenDigit !== undefined && spokenDigit <= 9) {
      out += String(spokenDigit); // "one" → 1
    } else if (/^[a-z0-9]+$/.test(tok)) {
      out += tok.toUpperCase(); // "abcde" → ABCDE, "1234" → 1234
    }
  }
  return out;
}

export function validatePan(pan: string): Check {
  const p = pan.toUpperCase().replace(/\s+/g, "");
  if (PAN_RE.test(p)) return { ok: true, value: p };
  return fail(
    `मुझे "${p || "कुछ नहीं"}" मिला। PAN में 10 अक्षर होते हैं: पहले 5 अंग्रेज़ी अक्षर, फिर 4 अंक, फिर 1 अक्षर। जैसे ABCDE1234F।`,
    `I got "${p || "nothing"}". A PAN has 10 characters: 5 letters, then 4 digits, then 1 letter. For example ABCDE1234F.`,
  );
}

/** Name in English letters, at least 2 letters. */
export function validateName(name: string): Check {
  const n = name.trim().replace(/\s+/g, " ");
  if (!/[A-Za-z]{2,}/.test(n)) return fail("मुझे नाम समझ नहीं आया।", "I didn't understand the name.");
  if (/[^A-Za-z .']/.test(n)) {
    return fail("नाम में सिर्फ़ अंग्रेज़ी अक्षर होने चाहिए।", "The name should have English letters only.");
  }
  return { ok: true, value: n };
}
