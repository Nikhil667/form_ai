// Language selection: which language the user talks to the app in.
// (The form's own language is separate — this slip is always filled in English.)

import { createContext, useContext, type ReactNode } from "react";
import { hi, type Strings } from "./hi";
import { en } from "./en";

export type Lang = "hi" | "en";
export type { Strings };

export const STRINGS: Record<Lang, Strings> = { hi, en };

/** Speech recognition / text-to-speech language code for each conversation language. */
export const SPEECH_LANG: Record<Lang, "hi-IN" | "en-IN"> = { hi: "hi-IN", en: "en-IN" };

/** "29/11/2026" → "29 नवंबर 2026" / "29 November 2026" (reads naturally aloud) */
export function spokenDate(ddmmyyyy: string, lang: Lang): string {
  const [d, m, y] = ddmmyyyy.split("/").map(Number);
  return `${d} ${STRINGS[lang].months[m - 1]} ${y}`;
}

const LangContext = createContext<{ lang: Lang; t: Strings }>({ lang: "hi", t: hi });

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={{ lang, t: STRINGS[lang] }}>{children}</LangContext.Provider>;
}

/** Current language and its strings, for components. */
export function useT() {
  return useContext(LangContext);
}
