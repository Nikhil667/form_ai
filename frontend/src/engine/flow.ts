// The conversation engine: one field at a time, ask → listen → check → confirm → next.
//
// Pure functions only (state in → state out). No browser APIs here, so the whole
// conversation can be unit-tested without a microphone. The UI speaks `say` whenever
// `sayId` changes, and starts listening if `listen` is true.

import type { Answer, FormDef, FormField } from "../types";
import { detectCommand, detectYesNo, type Command } from "./commands";
import { parseAmount, parseDigitSequence } from "../parsing/hindiNumbers";
import { amountToWords, formatINR } from "../parsing/amountToWords";
import { formatDate, parseSpokenDate } from "../parsing/dates";
import {
  validateAccountNumber,
  validateAmount,
  validateMobile,
  validateName,
  validatePan,
  parsePan,
  type Check,
} from "../parsing/validators";
import {
  parseDenominations,
  denominationTotal,
  NOTE_VALUES,
  type Denominations,
} from "../parsing/denominations";
import { toEnglishName, spellOut } from "../parsing/cleanup";
import { hasDevanagari } from "../parsing/normalize";
import { transliterate } from "../parsing/transliterate";
import { hi, spokenDateHi } from "../i18n/hi";

export type Phase = "ask" | "confirm" | "repeatEntry" | "info" | "done";

export interface FlowState {
  /** Index into form.fields */
  index: number;
  phase: Phase;
  answers: Record<string, Answer>;
  /** Value heard and waiting for the user's "yes" */
  candidate: Answer | null;
  /** Digits collected so far when an ID is spoken in pieces */
  partial: string;
  /** Failed tries on the current field */
  attempts: number;
  /** What the app is saying now (spoken + shown) */
  say: string;
  /** Increments every time there is something new to say */
  sayId: number;
  /** What "दोबारा" repeats */
  prompt: string;
  /** Start listening after speaking */
  listen: boolean;
  /** After repeated failures, point to the typing option */
  suggestTyping: boolean;
  /** Editing one field from the review screen: return to done afterwards */
  singleEdit: boolean;
  /** Last problem, shown in red */
  error: string | null;
  /** Notes heard but not accepted (don't add up) — pre-filled in the tap editor to fix */
  draftNotes: Denominations | null;
  /** selfFill: the user said "done"; now asking them to check it against the passbook/card */
  checking: boolean;
}

export interface Ctx {
  today: Date;
}

type Interpretation =
  | { kind: "ok"; answer: Answer; readback: string }
  | { kind: "partial"; digits: string; say: string }
  | { kind: "error"; reason: string; notes?: Denominations };

// ---------------------------------------------------------------- helpers

const spacedDigits = (d: string) => d.split("").join(", ");
export const groupDigits = (d: string) => d.replace(/(.{4})(?=.)/g, "$1 ");

export function isVisible(field: FormField, answers: Record<string, Answer>): boolean {
  if (!field.showIf) return true;
  const v = Number(answers[field.showIf.field]?.value ?? 0);
  return v >= field.showIf.minAmount;
}

function findVisible(form: FormDef, from: number, dir: 1 | -1, answers: Record<string, Answer>): number {
  for (let i = from; i >= 0 && i < form.fields.length; i += dir) {
    if (isVisible(form.fields[i], answers)) return i;
  }
  return -1;
}

export function currentField(form: FormDef, s: FlowState): FormField | null {
  return s.phase === "done" ? null : form.fields[s.index] ?? null;
}

/** Visible fields, for progress display. */
export function visibleFields(form: FormDef, answers: Record<string, Answer>): FormField[] {
  return form.fields.filter((f) => isVisible(f, answers));
}

export function describeNotesHi(notes: Denominations): string {
  return NOTE_VALUES.filter((v) => notes[v])
    .map((v) => `${v} के ${notes[v]} नोट`)
    .join(", ");
}

export function describeNotesEn(notes: Denominations): string {
  return NOTE_VALUES.filter((v) => notes[v])
    .map((v) => `${v} × ${notes[v]} = ${formatINR(v * notes[v]!)}`)
    .join("\n");
}

/** Derived values (amount in words) are always computed fresh from the amount. */
export function valueFor(form: FormDef, field: FormField, answers: Record<string, Answer>): Answer | null {
  if (field.type === "amountWords") {
    const amount = Number(answers[field.derivedFrom ?? "amount"]?.value);
    if (!amount || !Number.isInteger(amount)) return null;
    const words = amountToWords(amount);
    return { value: words, display: words };
  }
  void form;
  return answers[field.id] ?? null;
}

/** Does this look like someone reading out an ID (4+ digits, or a PAN pattern)? */
export function looksSensitive(text: string): boolean {
  return parseDigitSequence(text).digits.length >= 4 || /[a-z]{5}\s*\d{4}\s*[a-z]/i.test(text);
}

// ---------------------------------------------------------------- interpret answers

function fromCheck<T>(c: Check<T>, ok: (v: T) => Interpretation): Interpretation {
  return c.ok ? ok(c.value) : { kind: "error", reason: c.reasonHi };
}

/** Mobile numbers read as 5+5 ("98765 43210"); other IDs in groups of 4. */
const groupMobile = (d: string) => (d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : groupDigits(d));

function interpretDigits(
  text: string,
  s: FlowState,
  minLen: number,
  validate: (d: string) => Check,
  what: string,
  group: (d: string) => string = groupDigits,
): Interpretation {
  const { digits } = parseDigitSequence(text);
  const all = s.partial + digits;
  if (all.length === 0) return { kind: "error", reason: hi.noDigits };
  if (all.length < minLen) {
    return { kind: "partial", digits: all, say: hi.partialDigits(all.length, spacedDigits(all)) };
  }
  return fromCheck(validate(all), (v) => ({
    kind: "ok",
    answer: { value: v, display: group(v) },
    readback: `${what}: ${spacedDigits(v)}। कुल ${v.length} अंक।`,
  }));
}

export function checkNotes(
  notes: Denominations,
  answers: Record<string, Answer>,
  unparsed: string[] = [],
  withdrawn: number[] = [],
): Interpretation {
  const total = denominationTotal(notes);
  // ₹2000 notes can't be deposited at a branch any more — say so plainly.
  if (withdrawn.length) {
    return { kind: "error", reason: hi.withdrawnNotes, notes };
  }
  if (total === 0) return { kind: "error", reason: hi.notesNotUnderstood };
  const amount = Number(answers.amount?.value ?? 0);
  const extra = unparsed.length ? ` ${hi.notesPartlyUnderstood(unparsed.join(", "))}` : "";
  if (amount && total !== amount) {
    return {
      kind: "error",
      reason: hi.notesMismatch(describeNotesHi(notes), formatINR(total), formatINR(amount), formatINR(Math.abs(amount - total))) + extra,
      notes,
    };
  }
  return {
    kind: "ok",
    answer: { value: describeNotesEn(notes), display: describeNotesEn(notes), notes },
    readback: `${describeNotesHi(notes)}। कुल ${formatINR(total)} रुपये${amount ? `, ${hi.notesMatch}` : ""}।${extra}`,
  };
}

function interpret(field: FormField, text: string, s: FlowState, ctx: Ctx): Interpretation {
  switch (field.type) {
    case "date": {
      const d = parseSpokenDate(text, ctx.today);
      if (!d) return { kind: "error", reason: hi.dateNotUnderstood };
      return { kind: "ok", answer: { value: d, display: d }, readback: `तारीख़: ${spokenDateHi(d)}।` };
    }
    case "name":
    case "branch": {
      const name = toEnglishName(text);
      const check =
        field.type === "name"
          ? validateName(name)
          : /[A-Za-z]{2,}/.test(name)
            ? ({ ok: true, value: name } as const)
            : ({ ok: false, reasonHi: hi.nameNotUnderstood } as const);
      return fromCheck(check, (v) => ({
        kind: "ok",
        answer: { value: v.toUpperCase(), display: v.toUpperCase() },
        readback: field.type === "name" ? `${v}। ${hi.spelling}: ${spellOut(v.toUpperCase())}।` : `${v}।`,
      }));
    }
    case "accountNumber":
      return interpretDigits(text, s, 9, validateAccountNumber, "खाता नंबर");
    case "mobile":
      return interpretDigits(text, s, 10, validateMobile, "मोबाइल नंबर", groupMobile);
    case "amount":
      return fromCheck(validateAmount(parseAmount(text)), (v) => ({
        kind: "ok",
        answer: { value: String(v), display: `₹ ${formatINR(v)}` },
        readback: `${formatINR(v)} रुपये।`,
      }));
    case "denominations": {
      const { notes, unparsed, withdrawn } = parseDenominations(text);
      return checkNotes(notes, s.answers, unparsed, withdrawn);
    }
    case "pan":
      return fromCheck(validatePan(parsePan(text)), (v) => ({
        kind: "ok",
        answer: { value: v, display: v },
        readback: `पैन: ${spellOut(v)}।`,
      }));
    default: {
      const cleaned = text.trim();
      if (!cleaned) return { kind: "error", reason: hi.notUnderstood };
      const v = hasDevanagari(cleaned) ? transliterate(cleaned) : cleaned;
      return { kind: "ok", answer: { value: v, display: v }, readback: `${v}।` };
    }
  }
}

// ---------------------------------------------------------------- transitions

function speak(s: FlowState, say: string, patch: Partial<FlowState> = {}): FlowState {
  return { ...s, listen: true, ...patch, say, sayId: s.sayId + 1 };
}

function finish(s: FlowState, prefix = ""): FlowState {
  return speak(s, prefix + hi.allDone, {
    phase: "done",
    candidate: null,
    partial: "",
    listen: false,
    singleEdit: false,
    error: null,
    prompt: hi.allDone,
  });
}

/** Move to a field and say its opening line. */
export function enterField(form: FormDef, s: FlowState, index: number, ctx: Ctx, prefix = ""): FlowState {
  if (index < 0 || index >= form.fields.length) return finish(s, prefix);
  const f = form.fields[index];
  const base: FlowState = {
    ...s,
    index,
    candidate: null,
    partial: "",
    attempts: 0,
    suggestTyping: false,
    error: null,
    draftNotes: null,
    checking: false,
  };

  if (f.type === "selfFill") {
    const prompt = `${f.questionHi} ${hi.sayDoneWhenWritten}`;
    return speak(base, prefix + prompt, { phase: "info", prompt });
  }
  if (f.type === "date") {
    const today = formatDate(ctx.today);
    const prompt = `${f.questionHi} ${hi.todayIs(spokenDateHi(today))}`;
    return speak(base, prefix + prompt, { phase: "confirm", candidate: { value: today, display: today }, prompt });
  }
  if (f.type === "amountWords") {
    const v = valueFor(form, f, s.answers);
    const prompt = v ? `${f.questionHi} ${hi.write}: ${v.value}। ${hi.sayYesToContinue}` : `${f.questionHi} ${hi.sayYesToContinue}`;
    return speak(base, prefix + prompt, { phase: "info", candidate: v, prompt });
  }
  if (f.type === "info") {
    const prompt = `${f.questionHi} ${hi.sayYesToContinue}`;
    return speak(base, prefix + prompt, { phase: "info", prompt });
  }
  return speak(base, prefix + f.questionHi, { phase: "ask", prompt: f.questionHi });
}

function commit(form: FormDef, s: FlowState, answer: Answer | null, ctx: Ctx, prefix = ""): FlowState {
  const f = form.fields[s.index];
  const answers = { ...s.answers };
  if (answer) answers[f.id] = answer;
  const next = { ...s, answers };
  if (s.singleEdit) return finish(next, prefix);
  return enterField(form, next, findVisible(form, s.index + 1, 1, answers), ctx, prefix);
}

export function initFlow(form: FormDef, ctx: Ctx): FlowState {
  const empty: FlowState = {
    index: 0,
    phase: "ask",
    answers: {},
    candidate: null,
    partial: "",
    attempts: 0,
    say: "",
    sayId: 0,
    prompt: "",
    listen: true,
    suggestTyping: false,
    singleEdit: false,
    error: null,
    draftNotes: null,
    checking: false,
  };
  return enterField(form, empty, findVisible(form, 0, 1, {}), ctx, hi.welcome);
}

/** Jump to one field from the review screen; afterwards return to done. */
export function editField(form: FormDef, s: FlowState, fieldId: string, ctx: Ctx): FlowState {
  const idx = form.fields.findIndex((f) => f.id === fieldId);
  if (idx === -1) return s;
  return enterField(form, { ...s, singleEdit: true }, idx, ctx);
}

function fail(s: FlowState, reason: string, patch: Partial<FlowState> = {}): FlowState {
  const attempts = s.attempts + 1;
  const suggestTyping = attempts >= 2;
  // Don't add "फिर से बोलिए" if the reason already tells them what to say.
  const tail = suggestTyping ? hi.orType : /बोलिए|बताइए/.test(reason) ? "" : hi.sayAgain;
  return speak(s, `${reason} ${tail}`.trim(), {
    attempts,
    suggestTyping,
    error: reason,
    ...patch,
  });
}

function propose(s: FlowState, r: Extract<Interpretation, { kind: "ok" }>): FlowState {
  const prompt = `${r.readback} ${hi.isThisRight}`;
  return speak(s, prompt, { phase: "confirm", candidate: r.answer, prompt, partial: "", error: null });
}

/** Commands that work in every phase. */
export function handleCommand(form: FormDef, s: FlowState, cmd: Command, ctx: Ctx): FlowState {
  const f = currentField(form, s);
  if (!f) return s;
  switch (cmd) {
    case "repeat":
      return speak(s, s.prompt);
    case "explain": {
      const tail =
        s.phase === "confirm"
          ? hi.isThisRight
          : f.type === "selfFill"
            ? s.checking ? (f.checkHi ?? hi.sayDoneWhenWritten) : hi.sayDoneWhenWritten
            : s.phase === "info"
              ? hi.sayYesToContinue
              : hi.nowSpeak;
      return speak(s, [f.explainHi, f.exampleHi, tail].filter(Boolean).join(" "));
    }
    case "back": {
      const prev = findVisible(form, s.index - 1, -1, s.answers);
      if (prev === -1) return speak(s, `${hi.firstQuestion} ${s.prompt}`);
      return enterField(form, { ...s, singleEdit: false }, prev, ctx);
    }
    case "skip":
      return commit(form, s, null, ctx, hi.skipped);
    case "yes":
    case "no":
      return handleYesNo(form, s, cmd, ctx);
  }
}

function handleYesNo(form: FormDef, s: FlowState, yn: "yes" | "no", ctx: Ctx): FlowState {
  const f = form.fields[s.index];
  if (s.phase === "info" && f.type === "selfFill") {
    if (yn === "yes") {
      // "Done" → ask them to check it themselves (we never see the value).
      if (f.checkHi && !s.checking) return speak(s, f.checkHi, { checking: true, prompt: f.checkHi });
      return commit(form, { ...s, checking: false }, { value: "", display: "", selfFilled: true }, ctx, hi.selfFillDone);
    }
    return speak(s, s.checking ? hi.checkAgain : hi.takeYourTime);
  }
  if (s.phase === "info") {
    return yn === "yes" ? commit(form, s, s.candidate, ctx) : speak(s, hi.whenReadySayYes);
  }
  if (s.phase === "confirm") {
    if (yn === "yes") {
      if (f.confirmTwice && s.candidate) {
        return speak(s, hi.askAgainForSafety(f.labelHi), { phase: "repeatEntry", partial: "", prompt: hi.askAgainForSafety(f.labelHi) });
      }
      return commit(form, s, s.candidate, ctx);
    }
    const prompt = f.type === "date" ? hi.sayTheDate : f.questionHi;
    return speak(s, `${hi.okSayAgain} ${prompt}`, { phase: "ask", candidate: null, partial: "", prompt });
  }
  // In ask phase a plain yes/no is not an answer.
  if (yn === "no" && s.partial) {
    return speak(s, hi.startOver, { partial: "" });
  }
  if (yn === "no" && f.optional) {
    return commit(form, s, null, ctx, hi.skipped);
  }
  return fail(s, hi.notUnderstood);
}

/** Main entry point: the user said (or typed) something. */
export function handleInput(form: FormDef, s: FlowState, text: string, ctx: Ctx): FlowState {
  const f = currentField(form, s);
  const t = text.trim();
  if (!f || !t) return s;

  const cmd = detectCommand(t);
  if (cmd && cmd !== "yes" && cmd !== "no") return handleCommand(form, s, cmd, ctx);

  if (s.phase === "info") {
    // Privacy guard: if someone reads out their account number / mobile / PAN anyway,
    // don't use it, don't repeat it — just ask them to write it on paper instead.
    if (f.type === "selfFill" && looksSensitive(t)) return speak(s, hi.dontTellMe);
    if (cmd) return handleYesNo(form, s, cmd, ctx);
    return speak(s, f.type === "selfFill" ? hi.sayDoneWhenWritten : hi.sayYesToContinue);
  }

  if (s.phase === "confirm") {
    const yn = detectYesNo(t);
    if (yn) return handleYesNo(form, s, yn, ctx);
    // Maybe they just said the corrected value directly.
    const r = interpret(f, t, { ...s, partial: "" }, ctx);
    if (r.kind === "ok") return propose(s, r);
    return speak(s, hi.pleaseSayYesNo);
  }

  // ask / repeatEntry
  if (cmd) {
    // Short "हाँ"/"नहीं" during ask: handle as yes/no (skip optional, clear partial).
    // But a digit-only field might legitimately hear "ना"... digits win if any were found.
    if (!/\d/.test(t)) return handleYesNo(form, s, cmd, ctx);
  }

  const r = interpret(f, t, s, ctx);
  if (r.kind === "partial") return speak(s, r.say, { partial: r.digits, prompt: r.say, error: null });
  if (r.kind === "error") return fail(s, r.reason, r.notes ? { draftNotes: r.notes } : {});

  if (s.phase === "repeatEntry" && s.candidate) {
    if (r.answer.value === s.candidate.value) {
      return commit(form, s, s.candidate, ctx, hi.bothMatch);
    }
    const msg = hi.bothDiffer(spacedDigits(s.candidate.value), spacedDigits(r.answer.value));
    return speak(s, `${msg} ${f.questionHi}`, {
      phase: "ask",
      candidate: null,
      partial: "",
      prompt: f.questionHi,
      error: msg,
    });
  }
  return propose(s, r);
}

/** Notes edited with the +/- buttons instead of voice. */
export function submitNotes(form: FormDef, s: FlowState, notes: Denominations): FlowState {
  const r = checkNotes(notes, s.answers);
  if (r.kind === "ok") return propose(s, r);
  if (r.kind === "error") return speak(s, r.reason, { error: r.reason, listen: false, draftNotes: notes });
  void form;
  return s;
}

/** Microphone heard nothing. */
export function noSpeech(s: FlowState): FlowState {
  const attempts = s.attempts + 1;
  return speak(s, hi.heardNothing, { attempts, suggestTyping: attempts >= 2, listen: false });
}

/** Which recognizer language the current step needs. */
export function listenLangFor(form: FormDef, s: FlowState): "hi-IN" | "en-IN" {
  const f = currentField(form, s);
  // Yes/no and commands are always in Hindi.
  if (!f || s.phase === "confirm" || s.phase === "info") return "hi-IN";
  return f.listenLang ?? "hi-IN";
}
