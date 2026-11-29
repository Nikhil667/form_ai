// Voice commands the user can say at any point in the flow.

import { tokenize, simplify } from "../parsing/normalize";

export type Command = "yes" | "no" | "repeat" | "explain" | "back" | "skip";

// Multi-word phrases are checked first, so "समझ नहीं आया" is "explain", not "no".
const PHRASES: Array<[Command, string[]]> = [
  ["explain", ["समझ नहीं आया", "समझ नहीं", "क्या मतलब", "मतलब क्या", "नहीं समझा", "नहीं समझी", "what does it mean", "don't understand", "not understand", "what is this", "what is that", "what does this mean"]],
  ["repeat", ["फिर से", "एक बार और", "फिर से बोलो", "फिर बोलो", "say again", "once more", "one more time", "say that again", "come again"]],
  ["skip", ["छोड़ दो", "छोड़ दीजिए", "बाद में"]],
  ["back", ["पीछे जाओ", "वापस जाओ", "go back"]],
  ["yes", [
    "जी हां", "जी हाँ", "हां जी", "हाँ जी", "सही है", "ठीक है", "बिल्कुल सही",
    // "done" — after writing something on paper
    "हो गया", "हो गई", "हो गए", "लिख लिया", "लिख दिया", "कर दिया", "हो चुका", "ho gaya", "likh liya",
    "that's right", "that is right", "it's correct", "it is correct", "yes it is", "i have written it",
    "i wrote it", "all done", "i am done", "i'm done", "go ahead",
  ]],
  ["no", ["सही नहीं", "ठीक नहीं", "गलत है", "ग़लत है", "नहीं है", "जी नहीं", "नहीं जी", "not yet", "not correct", "that's wrong"]],
];

// Romanised forms ("samjhao") matter: name fields listen in Indian English, which writes
// Hindi words in Latin letters.
const WORDS: Array<[Command, string[]]> = [
  ["explain", ["समझाओ", "समझाइए", "समझाइये", "समझाना", "मतलब", "explain", "help", "मदद", "samjhao", "samjhaiye", "matlab"]],
  ["repeat", ["दोबारा", "दुबारा", "repeat", "again", "क्या", "what", "pardon", "dobara", "dubara", "kya"]],
  ["skip", ["छोड़ो", "skip", "next", "chhodo", "chodo"]],
  ["back", ["पीछे", "वापस", "पिछला", "back", "previous", "peeche", "piche", "wapas", "vapas"]],
  // "no" before "yes": if both appear ("जी नहीं"), re-asking is the safe choice.
  ["no", ["नहीं", "नही", "ना", "गलत", "ग़लत", "no", "nope", "wrong", "nahi", "nahin", "galat"]],
  ["yes", ["हां", "हाँ", "हा", "हम्म", "सही", "ठीक", "बिल्कुल", "जी", "yes", "yeah", "yep", "ok", "okay", "correct", "right", "haan", "ha", "han", "theek", "sahi", "hanji", "haanji", "done"]],
];

const PHRASE_LIST = PHRASES.flatMap(([cmd, ps]) => ps.map((p) => [cmd, tokenize(p).join(" ")] as const));
const WORD_MAP = new Map<string, Command>();
for (const [cmd, ws] of WORDS) for (const w of ws) WORD_MAP.set(simplify(w), cmd);

/**
 * Detect a command in a SHORT utterance (≤ 4 words). Longer utterances are treated as
 * answers, so "नहीं" inside "मेरे पास PAN नहीं है वो बाद में दूंगा" doesn't misfire.
 */
export function detectCommand(text: string, maxWords = 4): Command | null {
  const tokens = tokenize(text);
  if (tokens.length === 0 || tokens.length > maxWords) return null;
  const joined = tokens.join(" ");
  for (const [cmd, phrase] of PHRASE_LIST) {
    if (` ${joined} `.includes(` ${phrase} `)) return cmd;
  }
  // Single-word commands: first matching word wins, in priority order of WORDS.
  for (const [cmd] of WORDS) {
    if (tokens.some((t) => WORD_MAP.get(t) === cmd)) return cmd;
  }
  return null;
}

/** For a yes/no question: "yes", "no", or null if unclear. */
export function detectYesNo(text: string): "yes" | "no" | null {
  const cmd = detectCommand(text, 6);
  return cmd === "yes" || cmd === "no" ? cmd : null;
}
