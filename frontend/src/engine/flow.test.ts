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
const fieldId = (s: FlowState) => currentField(form, s)?.id ?? "done";

// Step-by-step script for the real slip, in field order.
const DATE = ["हाँ"];
const ACCOUNT_TYPE = ["हाँ"];
const ACCOUNT = ["1234 5678 9012", "हाँ", "1234 5678 9012"];
const NAME = ["my name is Rahul Kumar", "हाँ"];
const BRANCH = ["Andheri East", "हाँ"];
const AMOUNT_2500 = ["दो हज़ार पाँच सौ", "हाँ"];
const NOTES_2500 = ["पाँच सौ के चार नोट और सौ के पाँच नोट", "हाँ"];
const WORDS = ["हाँ"];
const MOBILE = ["98765 43210", "हाँ"];
const INFO_TAIL = ["हाँ", "हाँ", "हाँ", "हाँ"]; // cheques, signature, bank use, counterfoil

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
});

describe("full deposit slip by voice", () => {
  it("happy path fills every field", () => {
    const s = converse([
      ...DATE, ...ACCOUNT_TYPE, ...ACCOUNT, ...NAME, ...BRANCH, ...AMOUNT_2500,
      ...NOTES_2500, ...WORDS, ...MOBILE, ...INFO_TAIL,
    ]);
    expect(s.phase).toBe("done");
    expect(s.answers.date.value).toBe("29/11/2026");
    expect(s.answers.accountNumber.value).toBe("123456789012");
    expect(s.answers.name.value).toBe("RAHUL KUMAR");
    expect(s.answers.branch.value).toBe("ANDHERI EAST");
    expect(s.answers.amount.value).toBe("2500");
    expect(s.answers.denominations.notes).toEqual({ 500: 4, 100: 5 });
    expect(s.answers.amountWords.value).toBe("Two Thousand Five Hundred Only");
    expect(s.answers.mobile.value).toBe("9876543210");
    expect(s.answers.pan).toBeUndefined();
  });

  it("the drawn placeholder slip still works too", () => {
    const f = placeholderSlip;
    const s = converse(
      ["हाँ", "Andheri", "हाँ", "Rahul Kumar", "हाँ", "1234 5678 9012", "हाँ", "1234 5678 9012", "2500", "हाँ", "हाँ",
        "500 के 5 नोट", "हाँ", "9876543210", "हाँ", "हाँ", "हाँ", "हाँ"],
      initFlow(f, ctx),
      f,
    );
    expect(s.phase).toBe("done");
  });
});

describe("negative flows", () => {
  const atAccount = () => converse([...DATE, ...ACCOUNT_TYPE]);
  const atNotes = (amount = AMOUNT_2500) => converse([...ACCOUNT, ...NAME, ...BRANCH, ...amount], atAccount());

  it("misheard account number: user says no and re-enters", () => {
    let s = converse(["1234 5678 9999"], atAccount());
    expect(s.phase).toBe("confirm");
    s = converse(["नहीं"], s);
    expect(s.phase).toBe("ask");
    expect(fieldId(s)).toBe("accountNumber");
    s = converse(ACCOUNT, s);
    expect(s.answers.accountNumber.value).toBe("123456789012");
    expect(fieldId(s)).toBe("name");
  });

  it("account number differs the second time → start over", () => {
    const s = converse(["1234 5678 9012", "हाँ", "1234 5678 9013"], atAccount());
    expect(s.phase).toBe("ask");
    expect(fieldId(s)).toBe("accountNumber");
    expect(s.answers.accountNumber).toBeUndefined();
    expect(s.say).toContain("दोनों बार अलग नंबर मिले");
  });

  it("account number spoken in pieces is joined", () => {
    let s = converse(["1234 5678"], atAccount());
    expect(s.partial).toBe("12345678");
    expect(s.say).toContain("8 अंक");
    s = converse(["9012"], s);
    expect(s.phase).toBe("confirm");
    expect(s.candidate?.value).toBe("123456789012");
  });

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

  it("mobile spoken in pieces", () => {
    const s = converse([...NOTES_2500, ...WORDS, "98765 4321"], atNotes());
    expect(fieldId(s)).toBe("mobile");
    expect(s.partial).toBe("987654321");
    expect(converse(["0"], s).phase).toBe("confirm");
  });

  it("after two failures, suggests typing", () => {
    let s = converse(["बिल्ली"], atAccount());
    expect(s.suggestTyping).toBe(false);
    s = converse(["कुत्ता"], s);
    expect(s.suggestTyping).toBe(true);
  });

  it("explain, repeat, back", () => {
    let s = atAccount();
    const prompt = s.prompt;
    s = handleCommand(form, s, "explain", ctx);
    expect(s.say).toContain("पासबुक");
    s = converse(["दोबारा"], s);
    expect(s.say).toBe(prompt);
    s = converse(["पीछे"], s);
    expect(fieldId(s)).toBe("accountType");
  });

  it("PAN is asked only for ₹50,000 and above", () => {
    const s = converse(
      ["साठ हज़ार", "हाँ", "500 के 120 नोट", "हाँ", ...WORDS, ...MOBILE],
      converse([...ACCOUNT, ...NAME, ...BRANCH], atAccount()),
    );
    expect(fieldId(s)).toBe("pan");
    const s2 = converse(["a b c d e 1 2 3 4 f", "हाँ"], s);
    expect(s2.answers.pan.value).toBe("ABCDE1234F");
    expect(fieldId(s2)).toBe("cheques");
  });

  it("edit one field from review returns to done", () => {
    const done = converse([
      ...DATE, ...ACCOUNT_TYPE, ...ACCOUNT, ...NAME, ...BRANCH, ...AMOUNT_2500,
      ...NOTES_2500, ...WORDS, ...MOBILE, ...INFO_TAIL,
    ]);
    expect(done.phase).toBe("done");
    let s = editField(form, done, "name", ctx);
    expect(fieldId(s)).toBe("name");
    s = converse(["Rahul Sharma", "हाँ"], s);
    expect(s.phase).toBe("done");
    expect(s.answers.name.value).toBe("RAHUL SHARMA");
  });
});
