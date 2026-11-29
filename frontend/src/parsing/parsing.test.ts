import { describe, it, expect } from "vitest";
import { parseAmount, parseDigitSequence } from "./hindiNumbers";
import { amountToWords, formatINR } from "./amountToWords";
import { parseSpokenDate, formatDate } from "./dates";
import {
  validateMobile,
  validateAccountNumber,
  validateAmount,
  parsePan,
  validatePan,
  validateName,
} from "./validators";
import { parseDenominations, denominationTotal } from "./denominations";
import { transliterate } from "./transliterate";
import { toEnglishName, stripFillers } from "./cleanup";
import { detectCommand, detectYesNo } from "../engine/commands";

describe("parseAmount", () => {
  it.each([
    ["दो हज़ार पाँच सौ", 2500],
    ["दो हजार पांच सौ", 2500],
    ["पच्चीस सौ", 2500],
    ["ढाई हज़ार", 2500],
    ["डेढ़ लाख", 150000],
    ["साढ़े तीन हज़ार", 3500],
    ["सवा दो सौ", 225],
    ["पौने चार सौ", 375],
    ["1 लाख 20 हज़ार", 120000],
    ["एक लाख बीस हज़ार", 120000],
    ["₹2,500", 2500],
    ["2500 रुपये जमा करने हैं", 2500],
    ["1,20,000", 120000],
    ["२५००", 2500],
    ["बारह सौ पचास", 1250],
    ["हज़ार", 1000],
    ["two thousand five hundred", 2500],
    ["सात हज़ार तीन सौ अड़तालीस", 7348],
    ["दस करोड़", 100000000],
  ])("%s → %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it("returns null when there is no number", () => {
    expect(parseAmount("पता नहीं")).toBeNull();
  });
});

describe("parseDigitSequence", () => {
  it.each([
    ["चार पाँच छह सात", "4567"],
    ["4567 8901", "45678901"],
    ["डबल चार सात", "447"],
    ["पैंतालीस सड़सठ", "4567"],
    ["नाइन एट सेवन", "987"],
    ["मेरा नंबर है 98765 43210", "9876543210"],
    ["शून्य एक दो", "012"],
    ["double five six", "556"],
    ["नौ सौ", "900"],
    ["३२१", "321"],
  ])("%s → %s", (input, expected) => {
    expect(parseDigitSequence(input).digits).toBe(expected);
  });

  it("reports words it could not understand", () => {
    expect(parseDigitSequence("चार पाँच बिल्ली").ignored).toEqual(["बिल्ली"]);
  });
});

describe("amountToWords", () => {
  it.each([
    [2500, "Two Thousand Five Hundred Only"],
    [120000, "One Lakh Twenty Thousand Only"],
    [1, "One Only"],
    [15, "Fifteen Only"],
    [100, "One Hundred Only"],
    [1001, "One Thousand One Only"],
    [50000, "Fifty Thousand Only"],
    [99999, "Ninety Nine Thousand Nine Hundred Ninety Nine Only"],
    [10000000, "One Crore Only"],
    [12345678, "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Only"],
  ])("%d → %s", (n, expected) => {
    expect(amountToWords(n)).toBe(expected);
  });

  it("formats with Indian grouping", () => {
    expect(formatINR(120000)).toBe("1,20,000");
    expect(formatINR(2500)).toBe("2,500");
  });
});

describe("dates", () => {
  const today = new Date(2026, 10, 29); // 29 Nov 2026

  it("formats DD/MM/YYYY", () => {
    expect(formatDate(today)).toBe("29/11/2026");
  });

  it.each([
    ["आज", "29/11/2026"],
    ["आज की तारीख", "29/11/2026"],
    ["29/11/2026", "29/11/2026"],
    ["5-1-26", "05/01/2026"],
    ["29 नवंबर", "29/11/2026"],
    ["उनतीस नवंबर दो हज़ार छब्बीस", "29/11/2026"],
    ["1 जनवरी 2027", "01/01/2027"],
    ["15 august 2026", "15/08/2026"],
  ])("%s → %s", (input, expected) => {
    expect(parseSpokenDate(input, today)).toBe(expected);
  });

  it("rejects impossible dates", () => {
    expect(parseSpokenDate("31 फरवरी", today)).toBeNull();
    expect(parseSpokenDate("31/02/2026", today)).toBeNull();
  });
});

describe("validators", () => {
  it("mobile", () => {
    expect(validateMobile("9876543210")).toEqual({ ok: true, value: "9876543210" });
    expect(validateMobile("919876543210")).toEqual({ ok: true, value: "9876543210" });
    expect(validateMobile("09876543210")).toEqual({ ok: true, value: "9876543210" });
    const short = validateMobile("987654321");
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.reasonHi).toContain("9 अंक");
    expect(validateMobile("1234567890").ok).toBe(false);
  });

  it("account number", () => {
    expect(validateAccountNumber("12345678901").ok).toBe(true);
    const bad = validateAccountNumber("1234");
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reasonHi).toContain("4 अंक");
  });

  it("amount", () => {
    expect(validateAmount(2500)).toEqual({ ok: true, value: 2500 });
    expect(validateAmount(null).ok).toBe(false);
    expect(validateAmount(0).ok).toBe(false);
    expect(validateAmount(2500.5).ok).toBe(false);
  });

  it("PAN", () => {
    expect(parsePan("a b c d e 1 2 3 4 f")).toBe("ABCDE1234F");
    expect(parsePan("ABCDE 1234 F")).toBe("ABCDE1234F");
    expect(parsePan("abcde one two three four f")).toBe("ABCDE1234F");
    expect(validatePan("ABCDE1234F").ok).toBe(true);
    expect(validatePan("ABCD1234F").ok).toBe(false);
  });

  it("name", () => {
    expect(validateName("Rahul Kumar")).toEqual({ ok: true, value: "Rahul Kumar" });
    expect(validateName("राहुल").ok).toBe(false);
    expect(validateName("").ok).toBe(false);
  });
});

describe("denominations", () => {
  it.each([
    ["500 के 4 नोट और 100 के 5 नोट", { 500: 4, 100: 5 }, 2500],
    ["पाँच सौ के चार नोट और सौ के पाँच नोट", { 500: 4, 100: 5 }, 2500],
    ["500 x 4, 100 x 5", { 500: 4, 100: 5 }, 2500],
    ["चार पाँच सौ वाले और पाँच सौ वाले", { 500: 4, 100: 5 }, 2500],
    ["दो सौ के दस नोट", { 200: 10 }, 2000],
    ["4 notes of 500 and 3 of 100", { 500: 4, 100: 3 }, 2300],
    // English "of" is count-first: "5 notes of 100" is five ₹100 notes, not a hundred ₹5 notes
    ["4 notes of 500 and 5 notes of 100", { 500: 4, 100: 5 }, 2500],
    ["100 notes of 5", { 5: 100 }, 500],
    ["पाँच के दस नोट", { 5: 10 }, 50],
  ])("%s", (input, notes, total) => {
    const r = parseDenominations(input);
    expect(r.notes).toEqual(notes);
    expect(denominationTotal(r.notes)).toBe(total);
  });

  it("reports parts it could not understand", () => {
    const r = parseDenominations("500 के 4 नोट और कुछ सिक्के");
    expect(r.notes).toEqual({ 500: 4 });
    expect(r.unparsed).toHaveLength(1);
  });
});

describe("transliterate", () => {
  it.each([
    ["राहुल कुमार", "Rahul Kumar"],
    ["प्रकाश शर्मा", "Prakash Sharma"],
    ["कमला", "Kamla"],
    ["मोहन", "Mohan"],
    ["अमित", "Amit"],
    ["नवनीत", "Navneet"],
    ["शंकर", "Shankar"],
    ["अंबिका", "Ambika"],
    ["प्रीति", "Preeti"],
    ["सचिन गुप्ता", "Sachin Gupta"],
    ["ज़ाकिर", "Zakir"],
  ])("%s → %s", (input, expected) => {
    expect(transliterate(input)).toBe(expected);
  });
});

describe("cleanup", () => {
  it("strips fillers", () => {
    expect(stripFillers("मेरा नाम राहुल कुमार है")).toBe("राहुल कुमार");
    expect(toEnglishName("my name is rahul kumar")).toBe("Rahul Kumar");
    expect(toEnglishName("मेरा नाम राहुल कुमार है")).toBe("Rahul Kumar");
  });
});

describe("commands", () => {
  it.each([
    ["हाँ", "yes"],
    ["हां जी", "yes"],
    ["सही है", "yes"],
    ["नहीं", "no"],
    ["जी नहीं", "no"],
    ["समझ नहीं आया", "explain"],
    ["समझाओ", "explain"],
    ["दोबारा", "repeat"],
    ["फिर से बोलो", "repeat"],
    ["पीछे", "back"],
    ["छोड़ो", "skip"],
  ])("%s → %s", (input, expected) => {
    expect(detectCommand(input)).toBe(expected);
  });

  it("ignores long answers", () => {
    expect(detectCommand("मेरे पास अभी पैन कार्ड नहीं है वो बाद में दूंगा")).toBeNull();
  });

  it("yes/no only", () => {
    expect(detectYesNo("हाँ सही है")).toBe("yes");
    expect(detectYesNo("दोबारा")).toBeNull();
  });
});
