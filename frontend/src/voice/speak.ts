// Hindi text-to-speech using the browser's built-in voices (free, no API key).

let cachedVoices: SpeechSynthesisVoice[] = [];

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
  const exact = cachedVoices.filter((v) => v.lang.replace("_", "-") === lang);
  return (
    exact.find((v) => /google/i.test(v.name)) ??
    exact[0] ??
    cachedVoices.find((v) => v.lang.toLowerCase().startsWith(base))
  );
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

function speakOne(text: string, lang: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    // Chrome sometimes never fires "end": fall back to a timer based on length.
    const fallback = window.setTimeout(resolve, 2500 + text.length * 110);
    const done = () => {
      window.clearTimeout(fallback);
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}

/** Speak text; resolves when finished (or when interrupted by stopSpeaking/another speak). */
export async function speak(text: string, opts: { lang?: string; rate?: number } = {}): Promise<void> {
  if (!isTtsSupported() || !text.trim()) return;
  const myGen = ++generation;
  window.speechSynthesis.cancel();
  for (const sentence of splitSentences(text)) {
    if (myGen !== generation) return; // interrupted
    await speakOne(sentence, opts.lang ?? "hi-IN", opts.rate ?? 0.95);
  }
}

export function stopSpeaking() {
  generation++;
  if (isTtsSupported()) window.speechSynthesis.cancel();
}
