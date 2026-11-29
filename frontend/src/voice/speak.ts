// Hindi text-to-speech using the browser's built-in voices (free, no API key).
//
// Phone quirks handled here:
//  - Phones only allow speech that starts from a tap → primeSpeech() on the first tap.
//  - Chrome can garbage-collect an utterance mid-sentence and never fire "end"
//    → keep a reference to every utterance until it finishes, plus a fallback timer.
//  - cancel() immediately followed by speak() is sometimes ignored → short pause after cancel.

let cachedVoices: SpeechSynthesisVoice[] = [];
const live = new Set<SpeechSynthesisUtterance>(); // prevents garbage collection mid-speech

export function isTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function loadVoices() {
  if (!isTtsSupported()) return;
  cachedVoices = window.speechSynthesis.getVoices();
}

if (isTtsSupported()) {
  loadVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
}

/** Prefer Google's Hindi voice (natural on Android/Chrome), else any Hindi voice. */
function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  if (cachedVoices.length === 0) loadVoices();
  const base = lang.split("-")[0];
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const exact = cachedVoices.filter((v) => norm(v.lang) === lang.toLowerCase());
  return (
    exact.find((v) => /google/i.test(v.name)) ??
    exact[0] ??
    cachedVoices.find((v) => norm(v.lang).startsWith(base))
  );
}

/**
 * Does this device have a voice for this language ("hi-IN", "en-IN")?
 * Voices load asynchronously on phones, so wait briefly for them before answering.
 */
export async function hasVoice(lang: string): Promise<boolean> {
  if (!isTtsSupported()) return false;
  for (let i = 0; i < 10 && cachedVoices.length === 0; i++) {
    await new Promise((r) => setTimeout(r, 200));
    loadVoices();
  }
  // Some phones report no voice list at all but still speak via the system engine.
  if (cachedVoices.length === 0) return true;
  return !!pickVoice(lang);
}

/**
 * Call inside a tap handler (e.g. the "start" button). Phones block speech that
 * doesn't start from a user tap; one silent utterance unlocks it for the session.
 */
export function primeSpeech() {
  if (!isTtsSupported()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  u.lang = "hi-IN";
  window.speechSynthesis.speak(u);
}

/**
 * Long utterances get cut off in Chrome after ~15 s, so speak sentence by sentence.
 * Splits after "।", "?", "!" and "." (but not inside numbers like 2.5).
 */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[।?!])\s+|(?<=\D\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

let generation = 0;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function speakOne(text: string, lang: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    live.add(u);
    // Fallback in case "end" never fires.
    const fallback = window.setTimeout(done, 2500 + text.length * 110);
    function done() {
      window.clearTimeout(fallback);
      live.delete(u);
      resolve();
    }
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}

/** Speak text; resolves when finished (or when interrupted by stopSpeaking/another speak). */
export async function speak(text: string, opts: { lang?: string; rate?: number } = {}): Promise<void> {
  if (!isTtsSupported() || !text.trim()) return;
  const myGen = ++generation;
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    synth.cancel();
    await wait(80);
  }
  for (const sentence of splitSentences(text)) {
    if (myGen !== generation) return; // interrupted
    await speakOne(sentence, opts.lang ?? "hi-IN", opts.rate ?? 0.95);
  }
}

export function stopSpeaking() {
  generation++;
  if (isTtsSupported()) window.speechSynthesis.cancel();
}
