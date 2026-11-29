// Connects the pure flow engine to the speaker and microphone:
//   new `say` → speak it → (if listen) start the mic → heard text → engine → new `say` …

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
import { listen, isSttSupported, type ListenHandle } from "./listen";
import { speak, stopSpeaking } from "./speak";
import type { VoiceStatus } from "../components/MicButton";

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
  const sttSupported = useMemo(isSttSupported, []);
  const ctx: Ctx = useMemo(() => ({ today: new Date() }), []);

  const flowRef = useRef(flow);
  flowRef.current = flow;
  const handleRef = useRef<ListenHandle | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const stopListening = useCallback(() => {
    handleRef.current?.abort();
    handleRef.current = null;
  }, []);

  const startListening = useCallback(() => {
    if (!sttSupported || micBlocked) return;
    const s = flowRef.current;
    if (s.phase === "done") return;
    stopSpeaking();
    stopListening();
    setMicError(null);

    const h = listen(listenLangFor(form, s), setInterim);
    handleRef.current = h;
    setStatus("listening");

    h.result.then((r) => {
      if (handleRef.current !== h) return; // replaced by a newer session
      handleRef.current = null;
      setStatus("idle");
      setInterim("");
      if (r.ok) {
        setFlow(handleInput(form, flowRef.current, r.text, ctx));
      } else if (r.error === "no-speech") {
        setFlow(noSpeech(flowRef.current));
      } else if (r.error === "not-allowed") {
        setMicBlocked(true);
      } else if (r.error === "network") {
        setMicError("इंटरनेट की समस्या है। आवाज़ पहचानने के लिए इंटरनेट चाहिए। आप टाइप कर सकते हैं।");
      } else if (r.error !== "aborted") {
        setMicError("माइक में कोई समस्या आई। फिर से दबाएँ या टाइप करें।");
      }
    });
  }, [form, ctx, setFlow, sttSupported, micBlocked, stopListening]);

  // Whenever the engine has something new to say: say it, then listen.
  useEffect(() => {
    let cancelled = false;
    stopListening();
    (async () => {
      if (!mutedRef.current && flow.say) {
        setStatus("speaking");
        await speak(flow.say);
      }
      if (cancelled) return;
      setStatus("idle");
      if (flow.listen) startListening();
    })();
    return () => {
      cancelled = true;
      stopSpeaking();
      stopListening();
    };
    // Only re-run for a new utterance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.sayId]);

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
    else startListening();
  }, [startListening]);

  /** Speak the current line again (e.g. after unmuting). */
  const replay = useCallback(() => {
    stopListening();
    setStatus("speaking");
    speak(flowRef.current.say).then(() => setStatus("idle"));
  }, [stopListening]);

  return {
    status,
    interim,
    micBlocked,
    micError,
    sttSupported,
    act,
    submitText,
    checkNotes,
    toggleMic,
    replay,
  };
}
