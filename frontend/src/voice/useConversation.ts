// Connects the pure flow engine to the speaker and microphone:
//   new `say` → speak it → short pause → (if listen) start the mic → heard text → engine → …
//
// Phone-specific care:
//  - A failed *automatic* mic start is not treated as "blocked": we only switch to typing
//    when the browser's permission really says "denied". Otherwise the user taps the mic.
//  - A short pause after speaking, so the mic doesn't hear the speaker's echo or Android's beep.
//  - Keep the screen awake while filling (people look away to write on paper).
//  - Leaving the app (e.g. to check an SMS) stops speaking/listening cleanly.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormDef } from "../types";
import type { Command } from "../engine/commands";
import type { Denominations } from "../parsing/denominations";
import {
  handleCommand,
  handleInput,
  listenLangFor,
  noSpeech,
  submitNotes,
  type Ctx,
  type FlowState,
} from "../engine/flow";
import { listen, isSttSupported, micPermission, type ListenHandle } from "./listen";
import { hasVoice, speak, stopSpeaking } from "./speak";
import type { VoiceStatus } from "../components/MicButton";
import { STRINGS, SPEECH_LANG } from "../i18n";

const PAUSE_BEFORE_LISTEN_MS = 350;

/** Keep the phone screen on while this hook is mounted (where supported). */
function useWakeLock() {
  useEffect(() => {
    type Sentinel = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } };
    if (!nav.wakeLock) return;
    let sentinel: Sentinel | null = null;
    const acquire = () => {
      if (document.visibilityState === "visible") {
        nav.wakeLock!.request("screen").then((s) => (sentinel = s), () => {});
      }
    };
    acquire();
    document.addEventListener("visibilitychange", acquire); // the lock is dropped when the tab is hidden
    return () => {
      document.removeEventListener("visibilitychange", acquire);
      sentinel?.release().catch(() => {});
    };
  }, []);
}

export function useConversation(
  form: FormDef,
  flow: FlowState,
  setFlow: (f: FlowState) => void,
  muted: boolean,
) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [interim, setInterim] = useState("");
  const [micBlocked, setMicBlocked] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const sttSupported = useMemo(isSttSupported, []);
  const ctx: Ctx = useMemo(() => ({ today: new Date() }), []);
  const speechLang = SPEECH_LANG[flow.lang];
  const micText = STRINGS[flow.lang].mic;

  const flowRef = useRef(flow);
  flowRef.current = flow;
  const handleRef = useRef<ListenHandle | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const blockedRef = useRef(false);
  blockedRef.current = micBlocked;

  useWakeLock();

  // One-time checks: is the mic already denied? Is there a voice for this language?
  useEffect(() => {
    micPermission().then((p) => p === "denied" && setMicBlocked(true));
    hasVoice(speechLang).then((ok) => setNoVoice(!ok));
  }, [speechLang]);

  const stopListening = useCallback(() => {
    handleRef.current?.abort();
    handleRef.current = null;
  }, []);

  const startListening = useCallback(
    (auto: boolean) => {
      if (!sttSupported || blockedRef.current) return;
      const s = flowRef.current;
      if (s.phase === "done") return;
      stopSpeaking();
      stopListening();
      setMicError(null);

      const h = listen(listenLangFor(form, s), setInterim);
      handleRef.current = h;
      setStatus("listening");

      h.result.then(async (r) => {
        if (handleRef.current !== h) return; // replaced by a newer session
        handleRef.current = null;
        setStatus("idle");
        setInterim("");
        if (r.ok) {
          setFlow(handleInput(form, flowRef.current, r.text, ctx));
          return;
        }
        switch (r.error) {
          case "no-speech":
            setFlow(noSpeech(flowRef.current));
            break;
          case "not-allowed": {
            // Only give up on the mic if the permission is really denied.
            const p = await micPermission();
            if (p === "denied") setMicBlocked(true);
            else if (!auto) setMicError(micText.couldNotStart);
            // Automatic start refused (no recent tap): the mic button is shown; one tap fixes it.
            break;
          }
          case "audio-capture":
            setMicError(micText.busy);
            break;
          case "network":
            setMicError(micText.network);
            break;
          case "aborted":
            break;
          default:
            setMicError(micText.couldNotStart);
        }
      });
    },
    [form, ctx, setFlow, sttSupported, stopListening, micText],
  );

  // Whenever the engine has something new to say: say it, pause, then listen.
  useEffect(() => {
    let cancelled = false;
    stopListening();
    (async () => {
      if (!mutedRef.current && flow.say) {
        setStatus("speaking");
        await speak(flow.say, { lang: speechLang });
      }
      if (cancelled) return;
      setStatus("idle");
      if (!flow.listen) return;
      await new Promise((r) => setTimeout(r, PAUSE_BEFORE_LISTEN_MS));
      if (!cancelled && document.visibilityState === "visible") startListening(true);
    })();
    return () => {
      cancelled = true;
      stopSpeaking();
      stopListening();
    };
    // Only re-run for a new utterance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.sayId]);

  // Leaving the app/tab: stop talking and listening. Coming back: the mic button resumes.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopSpeaking();
        stopListening();
        setStatus("idle");
        setInterim("");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stopListening]);

  /** Button presses: हाँ / नहीं / दोबारा / समझाओ / पीछे / छोड़ें */
  const act = useCallback(
    (cmd: Command) => {
      stopSpeaking();
      stopListening();
      setFlow(handleCommand(form, flowRef.current, cmd, ctx));
    },
    [form, ctx, setFlow, stopListening],
  );

  /** Typed answer — goes through exactly the same checks as a spoken one. */
  const submitText = useCallback(
    (text: string) => {
      stopSpeaking();
      stopListening();
      setFlow(handleInput(form, flowRef.current, text, ctx));
    },
    [form, ctx, setFlow, stopListening],
  );

  const checkNotes = useCallback(
    (notes: Denominations) => {
      stopSpeaking();
      stopListening();
      setFlow(submitNotes(form, flowRef.current, notes));
    },
    [form, setFlow, stopListening],
  );

  /** Mic button: start listening, or finish early if already listening. */
  const toggleMic = useCallback(() => {
    if (handleRef.current) handleRef.current.stop();
    else startListening(false);
  }, [startListening]);

  /** Speak the current line again (e.g. after unmuting). */
  const replay = useCallback(() => {
    stopListening();
    setStatus("speaking");
    speak(flowRef.current.say, { lang: SPEECH_LANG[flowRef.current.lang] }).then(() => setStatus("idle"));
  }, [stopListening]);

  return {
    status,
    interim,
    micBlocked,
    micError,
    noVoice,
    sttSupported,
    act,
    submitText,
    checkNotes,
    toggleMic,
    replay,
  };
}
