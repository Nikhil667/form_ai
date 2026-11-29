// The main screen: one field at a time, by voice.

import { useCallback, useEffect, useState } from "react";
import type { FormDef } from "../types";
import { currentField, fieldText, visibleFields, type FlowState } from "../engine/flow";
import { useConversation } from "../voice/useConversation";
import { SlipViewer } from "../components/SlipViewer";
import { SlipZoom } from "../components/SlipZoom";
import { MicButton } from "../components/MicButton";
import { CopyCard } from "../components/CopyCard";
import { NotesEditor } from "../components/NotesEditor";
import { BackIcon, KeyboardIcon, MuteIcon, SpeakerIcon } from "../components/icons";
import type { Denominations } from "../parsing/denominations";
import { groupDigits } from "../engine/flow";
import { useT } from "../i18n";

interface Props {
  form: FormDef;
  flow: FlowState;
  setFlow: (f: FlowState) => void;
  onHome: () => void;
  onReview: () => void;
}

export function Guide({ form, flow, setFlow, onHome, onReview }: Props) {
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [notes, setNotes] = useState<Denominations>({});
  // Full-screen slip: undefined = closed, otherwise the field to zoom on
  const [zoomFocus, setZoomFocus] = useState<string | null | undefined>(undefined);
  const closeZoom = useCallback(() => setZoomFocus(undefined), []);

  const { t, lang } = useT();
  const convo = useConversation(form, flow, setFlow, muted);
  const field = currentField(form, flow);
  const ft = field ? fieldText(field, lang) : null;
  const visible = visibleFields(form, flow.answers);
  const stepNo = field ? visible.findIndex((f) => f.id === field.id) + 1 : visible.length;

  // When notes are heard (even if they don't add up), mirror them in the tap editor to fix.
  useEffect(() => {
    if (flow.candidate?.notes) setNotes(flow.candidate.notes);
    else if (flow.draftNotes) setNotes(flow.draftNotes);
  }, [flow.candidate, flow.draftNotes]);

  // Show an error once (in red), then whatever else the app said (the next instruction).
  const showError = !!flow.error && flow.phase !== "confirm";
  const sayRest =
    showError && flow.say.startsWith(flow.error!) ? flow.say.slice(flow.error!.length).trim() : flow.say;

  // Private steps: nothing to type or say except "done" — the value goes only on paper.
  const isSelfFill = field?.type === "selfFill";
  const showTyping = !isSelfFill && (typing || flow.suggestTyping || convo.micBlocked || !convo.sttSupported);
  const amount = flow.answers.amount ? Number(flow.answers.amount.value) : null;

  const sendTyped = () => {
    if (!typed.trim()) return;
    convo.submitText(typed);
    setTyped("");
  };

  const smallBtn =
    "rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 active:bg-slate-100";

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-brand-900 px-3 py-2 text-white">
        <button type="button" onClick={onHome} aria-label={t.ui.home} className="rounded-full p-1.5 active:bg-white/10">
          <BackIcon className="h-6 w-6" />
        </button>
        <div className="flex-1 truncate font-semibold">{lang === "en" ? form.titleEn : form.titleHi}</div>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-sm tabular-nums">
          {t.ui.step(Math.max(stepNo, 1), visible.length)}
        </span>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? t.ui.unmute : t.ui.mute}
          className="rounded-full p-1.5 active:bg-white/10"
        >
          {muted ? <MuteIcon className="h-6 w-6" /> : <SpeakerIcon className="h-6 w-6" />}
        </button>
      </header>

      {/* Progress */}
      <div className="h-1.5 bg-slate-200">
        <div
          className="h-full bg-amber-500 transition-all duration-500"
          style={{ width: `${(Math.max(stepNo - 1, 0) / Math.max(visible.length, 1)) * 100}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <SlipViewer
          form={form}
          answers={flow.answers}
          activeId={field?.id}
          zoom
          onOpen={(id) => setZoomFocus(id ?? field?.id ?? null)}
        />

        {field ? (
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-sm text-white">{field.labelEn}</span>
              <span className="text-sm font-semibold text-slate-600">{ft?.label}</span>
            </div>

            {showError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-lg text-red-800">⚠ {flow.error}</div>
            )}

            {sayRest && (
              <button
                type="button"
                onClick={convo.replay}
                className="text-left text-xl leading-relaxed text-slate-900"
                title={t.ui.replay}
              >
                {sayRest}
              </button>
            )}

            {isSelfFill && (
              <div className="rounded-xl border-2 border-brand-100 bg-brand-50 p-3 text-brand-900">
                <div className="mb-1 font-bold">{t.ui.selfFill}</div>
                <p className="text-sm leading-relaxed">{t.ui.privateField}</p>
                {ft?.find && (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">📖 {t.ui.findItIn}:</span> {ft.find}
                  </p>
                )}
              </div>
            )}

            {flow.partial && (
              <CopyCard value={groupDigits(flow.partial) + " …"} caption={t.ui.digitsSoFar(flow.partial.length)} />
            )}

            {flow.candidate && (flow.phase === "confirm" || flow.phase === "info") && (
              <CopyCard
                value={flow.candidate.display}
                cellGroups={field.cellGroups}
                caption={`${t.ui.whatToWrite} · ${t.ui.whereToWrite}${field.copyBoxes?.length ? ` · ${t.ui.alsoWriteHere}` : ""}`}
              />
            )}

            {flow.phase === "repeatEntry" && (
              <div className="rounded-lg bg-brand-50 px-3 py-2 text-brand-900">{t.ui.secondCheck}</div>
            )}

            {field.type === "denominations" && (flow.phase === "ask" || flow.phase === "confirm") && (
              <NotesEditor notes={notes} amount={amount} onChange={setNotes} onCheck={() => convo.checkNotes(notes)} />
            )}

            {/* Never show what was heard on a private step, in case someone reads out their number */}
            {convo.interim && !isSelfFill && <p className="italic text-slate-500">“{convo.interim}”</p>}
            {convo.micError && <p className="text-sm text-red-700">{convo.micError}</p>}
            {convo.micBlocked && <p className="text-sm text-amber-800">{t.mic.blocked}</p>}
            {convo.noVoice && !muted && <p className="text-sm text-amber-800">{t.mic.noVoice}</p>}
          </section>
        ) : (
          <section className="flex flex-col items-center gap-4 py-4 text-center">
            <p className="text-xl leading-relaxed">{flow.say}</p>
            <button
              type="button"
              onClick={onReview}
              className="w-full rounded-2xl bg-emerald-600 py-4 text-xl font-bold text-white shadow-lg"
            >
              {t.ui.seeAll}
            </button>
          </section>
        )}
      </div>

      {/* Controls */}
      {field && (
        <footer className="sticky bottom-0 z-20 flex flex-col gap-3 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          {flow.phase === "confirm" || (isSelfFill && flow.checking) ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => convo.act("no")}
                className="flex-1 rounded-2xl border-2 border-red-300 bg-white py-4 text-lg font-bold text-red-700 active:bg-red-50"
              >
                ✗ {t.ui.no}
              </button>
              <MicButton status={convo.status} size="sm" onClick={convo.toggleMic} disabled={!convo.sttSupported || convo.micBlocked} />
              <button
                type="button"
                onClick={() => convo.act("yes")}
                className="flex-1 rounded-2xl bg-emerald-600 py-4 text-lg font-bold text-white active:bg-emerald-700"
              >
                ✓ {isSelfFill ? t.ui.checkedIt : t.ui.yes}
              </button>
            </div>
          ) : flow.phase === "info" ? (
            <div className="flex items-center gap-3">
              <MicButton status={convo.status} size="sm" onClick={convo.toggleMic} disabled={!convo.sttSupported || convo.micBlocked} />
              <button
                type="button"
                onClick={() => convo.act("yes")}
                className="flex-1 rounded-2xl bg-brand-900 py-4 text-lg font-bold text-white"
              >
                {isSelfFill ? `✓ ${t.ui.writtenIt}` : `${t.ui.next} →`}
              </button>
            </div>
          ) : (
            <div className="flex justify-center">
              <MicButton status={convo.status} onClick={convo.toggleMic} disabled={!convo.sttSupported || convo.micBlocked} />
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={smallBtn} onClick={() => convo.act("repeat")}>
              🔁 {t.ui.repeat}
            </button>
            <button type="button" className={smallBtn} onClick={() => convo.act("explain")}>
              ❓ {t.ui.explain}
            </button>
            <button type="button" className={smallBtn} onClick={() => convo.act("back")}>
              ← {t.ui.back}
            </button>
            <button type="button" className={smallBtn} onClick={() => convo.act("skip")}>
              {t.ui.skip} →
            </button>
            <button type="button" className={smallBtn} onClick={() => setTyping((t) => !t)}>
              <KeyboardIcon className="mr-1 inline h-4 w-4" />
              {t.ui.type}
            </button>
          </div>

          {showTyping && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendTyped();
              }}
            >
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={t.ui.typePlaceholder}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-lg"
                inputMode={field.type === "accountNumber" || field.type === "mobile" ? "numeric" : "text"}
              />
              <button type="submit" className="rounded-xl bg-brand-900 px-4 font-semibold text-white">
                {t.ui.send}
              </button>
            </form>
          )}
        </footer>
      )}

      {zoomFocus !== undefined && (
        <SlipZoom form={form} answers={flow.answers} focusId={zoomFocus} onClose={closeZoom} />
      )}
    </main>
  );
}
