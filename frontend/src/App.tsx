import { useState } from "react";
import { Home } from "./screens/Home";
import { Guide } from "./screens/Guide";
import { Review } from "./screens/Review";
import { sampleSlip } from "./forms/sample-slip";
import { editField, initFlow, type FlowState } from "./engine/flow";
import { primeSpeech, stopSpeaking } from "./voice/speak";
import { isSttSupported, requestMic } from "./voice/listen";
import type { FormDef } from "./types";

type Screen = "home" | "guide" | "review";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [form] = useState<FormDef>(sampleSlip);
  const [flow, setFlow] = useState<FlowState | null>(null);

  const goHome = () => {
    stopSpeaking();
    setScreen("home");
  };

  // Runs inside the "start" tap: phones only allow speech and the mic prompt from a tap.
  const start = async () => {
    primeSpeech(); // must be synchronous within the tap
    if (isSttSupported()) await requestMic(); // permission prompt now, not mid-question
    setFlow(initFlow(form, { today: new Date() }));
    setScreen("guide");
  };

  if (screen === "guide" && flow) {
    return (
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
  }

  if (screen === "review" && flow) {
    return (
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
  }

  return <Home onStartSample={start} />;
}
