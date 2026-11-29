import type { Denominations } from "./parsing/denominations";

/** How the app treats a field's answer. */
export type FieldType =
  | "date"
  | "branch"
  | "name"
  | "accountNumber"
  | "amount"
  | "amountWords" // derived from the amount, nothing to ask
  | "denominations"
  | "mobile"
  | "pan"
  | "text" // any other free text (AI-extracted forms)
  | "info" // nothing to write: signature, "for bank use only", tips
  | "selfFill"; // sensitive (account no., mobile, PAN): we explain where to find it,
  //               the user writes it on paper. The app never asks for, hears, shows or stores it.

export type ListenLang = "hi-IN" | "en-IN";

/** Position on the form image, as fractions (0–1) of image width/height. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FormField {
  id: string;
  /** Label exactly as printed on the form */
  labelEn: string;
  /** Short Hindi name */
  labelHi: string;
  /** What the app asks / says when it reaches this field */
  questionHi: string;
  /** Simpler explanation for "समझाओ" */
  explainHi: string;
  exampleHi?: string;
  type: FieldType;
  /** Wrong value has serious consequences → always confirmed carefully */
  critical?: boolean;
  /** Ask the value a second time and compare (account number) */
  confirmTwice?: boolean;
  /** Which speech recognizer to use. Names/places: en-IN gives English letters. */
  listenLang?: ListenLang;
  optional?: boolean;
  /** Only show when another field's amount is at least this much (PAN ≥ ₹50,000) */
  showIf?: { field: string; minAmount: number };
  /** For derived fields: which field this is computed from */
  derivedFrom?: string;
  /** Where to write it */
  box?: Box;
  /** The same value is written again elsewhere (counterfoil / receipt part) */
  copyBoxes?: Box[];
  /** Denomination table: where each note's count and amount go, row by row */
  noteRows?: Array<{ value: number; count: Box; amount: Box }>;
  /** Don't draw the value on the image (the form has no real box for it, e.g. PAN here) */
  noOverlay?: boolean;
  /**
   * The box is split into one-character cells (e.g. date as DD MM YYYY, 8 cells, no slashes).
   * Each group has a size and a Hindi label ("दिन", "महीना", "साल").
   */
  cellGroups?: Array<{ size: number; labelHi: string; labelEn?: string }>;
  /** English version of the texts above, for the English conversation */
  en?: FieldText;
  /** selfFill: where to find the information, short (for the review screen) */
  findHi?: string;
  /** selfFill: a check the user does on their own after writing (e.g. compare with passbook) */
  checkHi?: string;
}

/** The texts of a field in one conversation language. */
export interface FieldText {
  label: string;
  question: string;
  explain: string;
  example?: string;
  find?: string;
  check?: string;
}

export interface FormDef {
  id: string;
  titleEn: string;
  titleHi: string;
  image: string;
  /** height / width of the image, for laying out text over it */
  aspect: number;
  fields: FormField[];
}

export interface Answer {
  /** What to write on the form */
  value: string;
  /** How to show it on screen (may be grouped / formatted) */
  display: string;
  notes?: Denominations;
  /** selfFill: the user confirmed they wrote it themselves (no value is ever stored) */
  selfFilled?: boolean;
}
