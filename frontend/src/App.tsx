import { useEffect, useState } from "react";
import { Home } from "./screens/Home";
import { Guide } from "./screens/Guide";
import { Review } from "./screens/Review";
import { sampleSlip } from "./forms/sample-slip";
import { editField, initFlow, type FlowState } from "./engine/flow";
import { primeSpeech, stopSpeaking } from "./voice/speak";
import { isSttSupported, requestMic } from "./voice/listen";
import { LangProvider, type Lang } from "./i18n";
import type { FormDef } from "./types";

type Screen = "home" | "guide" | "review";

// Remember the chosen conversation language on this device (a convenience only —
// no answers are ever stored).
const LANG_KEY = "nivaforms.lang";
function loadLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === "en" || v === "hi" ? v : "hi";
  } catch {
    return "hi";
  }
}
function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Private mode / storage blocked: fine, just not remembered.
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [form] = useState<FormDef>(sampleSlip);
  const [flow, setFlow] = useState<FlowState | null>(null);
  const [lang, setLang] = useState<Lang>(loadLang);

  // The conversation keeps the language it started in; the home screen shows the current choice.
  const activeLang: Lang = screen !== "home" && flow ? flow.lang : lang;
  useEffect(() => {
    document.documentElement.lang = activeLang;
  }, [activeLang]);

  const changeLang = (l: Lang) => {
    setLang(l);
    saveLang(l);
  };

  const goHome = () => {
    stopSpeaking();
    setScreen("home");
  };

  // Runs inside the "start" tap: phones only allow speech and the mic prompt from a tap.
  const start = async () => {
    primeSpeech(); // must be synchronous within the tap
    if (isSttSupported()) await requestMic(); // permission prompt now, not mid-question
    setFlow(initFlow(form, { today: new Date() }, lang));
    setScreen("guide");
  };

  let content;
  if (screen === "guide" && flow) {
    content = (
      <Guide
        form={form}
        flow={flow}
        setFlow={setFlow}
        onHome={goHome}
        onReview={() => {
          stopSpeaking();
          setScreen("review");
        }}
      />
    );
  } else if (screen === "review" && flow) {
    content = (
      <Review
        form={form}
        flow={flow}
        onHome={goHome}
        onNew={() => {
          // Wipe all answers — nothing is kept anywhere.
          setFlow(null);
          setScreen("home");
        }}
        onEdit={(id) => {
          setFlow(editField(form, flow, id, { today: new Date() }));
          setScreen("guide");
        }}
      />
    );
  } else {
    content = <Home onLangChange={changeLang} onStartSample={start} />;
  }

  return <LangProvider lang={activeLang}>{content}</LangProvider>;
}
