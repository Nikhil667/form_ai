import { describe, it, expect } from "vitest";
import { sampleSlip } from "../forms/sample-slip";
import { placeholderSlip } from "../forms/sample-slip/placeholder";
import { initFlow, handleInput, handleCommand, editField, currentField, submitNotes, type FlowState } from "./flow";
import type { FormDef } from "../types";

const ctx = { today: new Date(2026, 10, 29) };
const form = sampleSlip;

/** Say a sequence of things and return the final state. */
function converse(lines: string[], start: FlowState = initFlow(form, ctx), f: FormDef = form): FlowState {
  return lines.reduce((s, line) => handleInput(f, s, line, ctx), start);
}
const fieldId = (s: FlowState, f: FormDef = form) => currentField(f, s)?.id ?? "done";

// Step-by-step script for the real slip, in field order.
const DATE = ["हाँ"];
const ACCOUNT_TYPE = ["हाँ"];
const SELF_FILL = ["हो गया", "हाँ"]; // "written it" → "checked it against passbook/card"
const NAME = ["my name is Rahul Kumar", "हाँ"];
const BRANCH = ["Andheri East", "हाँ"];
const AMOUNT_2500 = ["दो हज़ार पाँच सौ", "हाँ"];
const NOTES_2500 = ["पाँच सौ के चार नोट और सौ के पाँच नोट", "हाँ"];
const WORDS = ["हाँ"];
const INFO_TAIL = ["हाँ", "हाँ", "हाँ", "हाँ"]; // cheques, signature, bank use, counterfoil

const FULL_RUN = [
  ...DATE, ...ACCOUNT_TYPE, ...SELF_FILL, ...NAME, ...BRANCH, ...AMOUNT_2500,
  ...NOTES_2500, ...WORDS, ...SELF_FILL, ...INFO_TAIL,
];

describe("field order on the real slip", () => {
  it("matches the conversation order", () => {
    expect(form.fields.map((f) => f.id)).toEqual([
      "date", "accountType", "accountNumber", "name", "branch", "amount", "denominations",
      "amountWords", "mobile", "pan", "cheques", "signature", "bankUse", "counterfoil",
    ]);
  });

  it("every box is inside the image", () => {
    for (const f of form.fields) {
      for (const b of [f.box, ...(f.copyBoxes ?? []), ...(f.noteRows ?? []).flatMap((r) => [r.count, r.amount])]) {
        if (!b) continue;
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(1);
        expect(b.y + b.h).toBeLessThanOrEqual(1);
      }
    }
  });

  it("sensitive fields are never asked by voice", () => {
    for (const id of ["accountNumber", "mobile", "pan"]) {
      expect(form.fields.find((f) => f.id === id)?.type).toBe("selfFill");
    }
  });
});

describe("full deposit slip by voice", () => {
  it("happy path completes every step", () => {
    const s = converse(FULL_RUN);
    expect(s.phase).toBe("done");
    expect(s.answers.date.value).toBe("29/11/2026");
    expect(s.answers.name.value).toBe("RAHUL KUMAR");
    expect(s.answers.branch.value).toBe("ANDHERI EAST");
    expect(s.answers.amount.value).toBe("2500");
    expect(s.answers.denominations.notes).toEqual({ 500: 4, 100: 5 });
    expect(s.answers.amountWords.value).toBe("Two Thousand Five Hundred Only");
    // Sensitive fields: only "the user wrote it", never a value
    expect(s.answers.accountNumber).toEqual({ value: "", display: "", selfFilled: true });
    expect(s.answers.mobile).toEqual({ value: "", display: "", selfFilled: true });
    expect(s.answers.pan).toBeUndefined(); // < ₹50,000
  });
});

describe("privacy: account number, mobile, PAN", () => {
  const atAccount = () => converse([...DATE, ...ACCOUNT_TYPE]);

  it("explains where to find the account number, without asking for it", () => {
    const s = atAccount();
    expect(fieldId(s)).toBe("accountNumber");
    expect(s.say).toContain("पासबुक");
    expect(s.say).toContain("बताने की ज़रूरत नहीं");
    expect(s.listen).toBe(true); // listens only for "हो गया"
  });

  it("if the user reads out their number anyway: warns, doesn't keep or repeat it", () => {
    const s = converse(["मेरा खाता नंबर 1234 5678 9012 है"], atAccount());
    expect(fieldId(s)).toBe("accountNumber");
    expect(s.say).toContain("मत बताइए");
    expect(s.say).not.toMatch(/\d{3}/);
    expect(JSON.stringify(s)).not.toContain("1234");
    expect(s.answers.accountNumber).toBeUndefined();
  });

  it("a PAN read out loud is also refused", () => {
    const s = converse(["ABCDE1234F"], atAccount());
    expect(s.say).toContain("मत बताइए");
    expect(JSON.stringify(s)).not.toContain("ABCDE");
  });

  it("after writing, asks the user to check against the passbook; 'no' → check again", () => {
    let s = converse(["हो गया"], atAccount());
    expect(s.checking).toBe(true);
    expect(s.say).toContain("मिलाकर");
    s = converse(["नहीं"], s);
    expect(s.checking).toBe(true);
    expect(fieldId(s)).toBe("accountNumber");
    s = converse(["हाँ"], s);
    expect(fieldId(s)).toBe("name");
    expect(s.answers.accountNumber.selfFilled).toBe(true);
  });

  it("'not yet' while writing → waits patiently", () => {
    const s = converse(["अभी नहीं"], atAccount());
    expect(fieldId(s)).toBe("accountNumber");
    expect(s.checking).toBe(false);
    expect(s.say).toContain("आराम से");
  });

  it("mobile can be skipped", () => {
    const atMobile = converse([...SELF_FILL, ...NAME, ...BRANCH, ...AMOUNT_2500, ...NOTES_2500, ...WORDS], atAccount());
    expect(fieldId(atMobile)).toBe("mobile");
    const s = converse(["छोड़ो"], atMobile);
    expect(fieldId(s)).toBe("cheques");
    expect(s.answers.mobile).toBeUndefined();
  });

  it("PAN guidance appears only for ₹50,000 and above", () => {
    const s = converse(
      [...SELF_FILL, ...NAME, ...BRANCH, "साठ हज़ार", "हाँ", "500 के 120 नोट", "हाँ", ...WORDS, ...SELF_FILL],
      atAccount(),
    );
    expect(fieldId(s)).toBe("pan");
    expect(s.say).toContain("पैन कार्ड");
    const s2 = converse(SELF_FILL, s);
    expect(s2.answers.pan.selfFilled).toBe(true);
    expect(fieldId(s2)).toBe("cheques");
  });
});

describe("negative flows on the real slip", () => {
  const atNotes = () => converse([...DATE, ...ACCOUNT_TYPE, ...SELF_FILL, ...NAME, ...BRANCH, ...AMOUNT_2500]);

  it("cash notes don't add up → exact difference, fix with tap editor", () => {
    const start = atNotes();
    expect(fieldId(start)).toBe("denominations");
    const s = converse(["500 के 4 नोट और 100 के 3 नोट"], start);
    expect(s.phase).toBe("ask");
    expect(s.error).toContain("2,300");
    expect(s.error).toContain("200 रुपये का फ़र्क");
    expect(s.draftNotes).toEqual({ 500: 4, 100: 3 });
    const fixed = submitNotes(form, s, { 500: 4, 100: 5 });
    expect(fixed.phase).toBe("confirm");
  });

  it("₹2000 notes are explained, not counted", () => {
    const s = converse(["2000 का 1 नोट और 500 का 1 नोट"], atNotes());
    expect(s.phase).toBe("ask");
    expect(s.error).toContain("2000");
  });

  it("₹5 notes count", () => {
    const s = converse(["500 के 4 नोट, 100 के 4 नोट, 20 के 4 नोट, 5 के 4 नोट"], atNotes());
    expect(s.phase).toBe("confirm");
    expect(s.candidate?.notes).toEqual({ 500: 4, 100: 4, 20: 4, 5: 4 });
  });

  it("after two failures, suggests typing", () => {
    const atName = converse([...DATE, ...ACCOUNT_TYPE, ...SELF_FILL]);
    let s = converse(["123"], atName);
    expect(s.suggestTyping).toBe(false);
    s = converse(["456"], s);
    expect(s.suggestTyping).toBe(true);
  });

  it("explain, repeat, back", () => {
    let s = converse([...DATE, ...ACCOUNT_TYPE]);
    const prompt = s.prompt;
    s = handleCommand(form, s, "explain", ctx);
    expect(s.say).toContain("पासबुक");
    s = converse(["दोबारा"], s);
    expect(s.say).toBe(prompt);
    s = converse(["पीछे"], s);
    expect(fieldId(s)).toBe("accountType");
  });

  it("edit one field from review returns to done", () => {
    const done = converse(FULL_RUN);
    expect(done.phase).toBe("done");
    let s = editField(form, done, "name", ctx);
    expect(fieldId(s)).toBe("name");
    s = converse(["Rahul Sharma", "हाँ"], s);
    expect(s.phase).toBe("done");
    expect(s.answers.name.value).toBe("RAHUL SHARMA");
  });
});

describe("English conversation", () => {
  const start = () => initFlow(form, ctx, "en");
  const EN_RUN = [
    "yes", // date
    "yes", // account type
    "done", "yes", // account number: written, checked
    "my name is Rahul Kumar", "yes",
    "Andheri East", "yes",
    "two thousand five hundred", "yes",
    "4 notes of 500 and 5 notes of 100", "yes",
    "yes", // amount in words
    "done", "yes", // mobile
    "yes", "yes", "yes", "yes", // cheques, signature, bank use, counterfoil
  ];

  it("speaks English and fills the same English answers", () => {
    const s0 = start();
    expect(s0.say).toContain("Hello");
    expect(s0.say).toContain("29 November 2026");
    const s = converse(EN_RUN, s0);
    expect(s.phase).toBe("done");
    expect(s.say).toContain("Well done");
    expect(s.answers.name.value).toBe("RAHUL KUMAR");
    expect(s.answers.amount.value).toBe("2500");
    expect(s.answers.denominations.notes).toEqual({ 500: 4, 100: 5 });
    expect(s.answers.amountWords.value).toBe("Two Thousand Five Hundred Only");
    expect(s.answers.accountNumber.selfFilled).toBe(true);
  });

  it("no Hindi in anything the app says in English mode", () => {
    let s = start();
    const said: string[] = [s.say];
    for (const line of EN_RUN) {
      s = handleInput(form, s, line, ctx);
      said.push(s.say);
    }
    for (const line of said) expect(line).not.toMatch(/[ऀ-ॿ]/);
  });

  it("privacy guard and notes mismatch in English", () => {
    const atAccount = converse(["yes", "yes"], start());
    const s = converse(["my account number is 1234 5678 9012"], atAccount);
    expect(s.say).toContain("Stop!");
    expect(JSON.stringify(s)).not.toContain("1234");

    const atNotes = converse(["done", "yes", "Rahul Kumar", "yes", "Andheri", "yes", "2500", "yes"], atAccount);
    const m = converse(["4 notes of 500 and 3 notes of 100"], atNotes);
    expect(m.error).toContain("2,300");
    expect(m.error).toContain("difference is 200 rupees");
  });

  it("validation reasons come back in English", () => {
    const atName = converse(["yes", "yes", "done", "yes"], start());
    const s = converse(["123"], atName);
    expect(s.error).toBe("I didn't understand the name.");
  });
});

// The engine still supports asking IDs by voice (used by the drawn placeholder slip),
// so those code paths stay tested.
describe("voice-entered IDs (placeholder slip)", () => {
  const f = placeholderSlip;
  const atAccount = () => converse(["हाँ", "Andheri", "हाँ", "Rahul Kumar", "हाँ"], initFlow(f, ctx), f);

  it("full placeholder slip still works", () => {
    const s = converse(
      ["1234 5678 9012", "हाँ", "1234 5678 9012", "2500", "हाँ", "हाँ", "500 के 5 नोट", "हाँ", "9876543210", "हाँ", "हाँ", "हाँ", "हाँ"],
      atAccount(),
      f,
    );
    expect(s.phase).toBe("done");
  });

  it("account number differs the second time → start over", () => {
    const s = converse(["1234 5678 9012", "हाँ", "1234 5678 9013"], atAccount(), f);
    expect(fieldId(s, f)).toBe("accountNumber");
    expect(s.say).toContain("दोनों बार अलग नंबर मिले");
  });

  it("account number spoken in pieces is joined", () => {
    let s = converse(["1234 5678"], atAccount(), f);
    expect(s.partial).toBe("12345678");
    s = converse(["9012"], s, f);
    expect(s.candidate?.value).toBe("123456789012");
  });
});
