// Speech-to-text using the browser's Web Speech API (Chrome / Edge; free, no API key).
// Note: Chrome sends the audio to Google's servers to recognise it. We never store it.

export type ListenError =
  | "no-speech"
  | "not-allowed"
  | "audio-capture"
  | "network"
  | "aborted"
  | "unsupported"
  | "other";
export type ListenResult = { ok: true; text: string } | { ok: false; error: ListenError };

export interface ListenHandle {
  /** Stop listening and use what was heard so far */
  stop(): void;
  /** Stop and discard */
  abort(): void;
  result: Promise<ListenResult>;
}

// Minimal types — the Web Speech API is not in TypeScript's DOM library.
interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}
interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [i: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSttSupported(): boolean {
  return typeof window !== "undefined" && getCtor() !== null;
}

/** "granted" | "denied" | "prompt" | "unknown" — from the browser's permission settings. */
export async function micPermission(): Promise<"granted" | "denied" | "prompt" | "unknown"> {
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state;
  } catch {
    return "unknown"; // Safari/Firefox may not support querying the microphone
  }
}

/**
 * Ask for the microphone inside a tap (the "start" button), so the permission prompt
 * appears at a natural moment and later automatic listening is allowed.
 * The stream is closed immediately — speech recognition opens its own.
 */
export async function requestMic(timeoutMs = 15000): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false; // e.g. plain-http page on a phone
  const ask = navigator.mediaDevices.getUserMedia({ audio: true }).then(
    (stream) => {
      stream.getTracks().forEach((t) => t.stop());
      return true;
    },
    () => false,
  );
  // Never let an ignored prompt freeze the start button.
  const timeout = new Promise<boolean>((r) => setTimeout(() => r(false), timeoutMs));
  return Promise.race([ask, timeout]);
}

/**
 * Listen for one utterance.
 * @param lang "hi-IN" for Hindi answers, "en-IN" for names/places (returns English letters)
 * @param onInterim live partial text, to show the user what is being heard
 */
export function listen(lang: string, onInterim?: (text: string) => void): ListenHandle {
  const Ctor = getCtor();
  if (!Ctor) {
    return { stop() {}, abort() {}, result: Promise.resolve({ ok: false, error: "unsupported" }) };
  }

  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let finalText = "";
  let interimText = "";
  let error: ListenError | null = null;
  let aborted = false;

  const result = new Promise<ListenResult>((resolve) => {
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + " ";
        else interim += r[0].transcript;
      }
      interimText = interim;
      onInterim?.((finalText + interim).trim());
    };
    rec.onerror = (e) => {
      const map: Record<string, ListenError> = {
        "no-speech": "no-speech",
        "not-allowed": "not-allowed",
        "service-not-allowed": "not-allowed",
        "audio-capture": "audio-capture", // no mic, or another app is using it
        network: "network",
        aborted: "aborted",
      };
      error = map[e.error] ?? "other";
    };
    rec.onend = () => {
      if (aborted) return resolve({ ok: false, error: "aborted" });
      // Chrome sometimes ends with only interim text — use it rather than lose the answer.
      const text = (finalText || interimText).trim();
      if (text) return resolve({ ok: true, text });
      resolve({ ok: false, error: error ?? "no-speech" });
    };
  });

  try {
    rec.start();
  } catch {
    return { stop() {}, abort() {}, result: Promise.resolve({ ok: false, error: "other" }) };
  }

  return {
    stop: () => rec.stop(),
    abort: () => {
      aborted = true;
      rec.abort();
    },
    result,
  };
}
