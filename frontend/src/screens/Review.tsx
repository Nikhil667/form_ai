// The "copy sheet": every field, what to write, and where. Tap a field to change it.

import { useCallback, useState } from "react";
import type { FormDef } from "../types";
import { fieldText, isVisible, valueFor, type FlowState } from "../engine/flow";
import { SlipViewer } from "../components/SlipViewer";
import { SlipZoom } from "../components/SlipZoom";
import { CellBoxes } from "../components/CellBoxes";
import { BackIcon, LockIcon } from "../components/icons";
import { denominationTotal } from "../parsing/denominations";
import { formatINR } from "../parsing/amountToWords";
import { useT } from "../i18n";

interface Props {
  form: FormDef;
  flow: FlowState;
  onEdit: (fieldId: string) => void;
  onHome: () => void;
  onNew: () => void;
}

export function Review({ form, flow, onEdit, onHome, onNew }: Props) {
  const { t, lang } = useT();
  const fields = form.fields.filter((f) => isVisible(f, flow.answers));
  // Full-screen zoom: null = closed; { focus } = open, zoomed on that field
  const [zoom, setZoom] = useState<{ focus: string | null } | null>(null);
  const closeZoom = useCallback(() => setZoom(null), []);

  // If the amount was changed after the notes were entered, they may not add up any more.
  const notes = flow.answers.denominations?.notes;
  const amount = Number(flow.answers.amount?.value ?? 0);
  const notesMismatch = notes && amount && denominationTotal(notes) !== amount;

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-brand-900 px-3 py-2 text-white">
        <button type="button" onClick={onHome} aria-label={t.ui.home} className="rounded-full p-1.5 active:bg-white/10">
          <BackIcon className="h-6 w-6" />
        </button>
        <div className="flex-1 font-semibold">{t.ui.reviewTitle}</div>
        <button type="button" onClick={onNew} className="rounded-full bg-white/15 px-3 py-1 text-sm">
          {t.ui.newForm}
        </button>
      </header>

      <div className="flex flex-col gap-4 p-4">
        <p className="text-lg text-slate-800">{t.ui.reviewSub}</p>
        <SlipViewer form={form} answers={flow.answers} numbered onOpen={(id) => setZoom({ focus: id })} />

        {notesMismatch ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
            {t.ui.notesReviewMismatch(formatINR(denominationTotal(notes)), formatINR(amount))}
          </div>
        ) : null}

        <ol className="flex flex-col gap-3">
          {fields.map((f, i) => {
            const n = i + 1;
            const v = valueFor(form, f, flow.answers);
            const ft = fieldText(f, lang);
            const isInfo = f.type === "info";
            return (
              <li key={f.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-white">
                    {n}
                  </span>
                  <span className="font-mono text-sm font-semibold">{f.labelEn}</span>
                  <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-800">· {ft.label}</span>
                </div>
                <div className="mb-2 flex gap-2">
                  {f.box && (
                    <button
                      type="button"
                      onClick={() => setZoom({ focus: f.id })}
                      className="rounded-full border-2 border-slate-300 px-3 py-1 text-sm font-semibold text-slate-800"
                    >
                      🔍 {t.ui.seeOnSlip}
                    </button>
                  )}
                  {!isInfo && f.type !== "amountWords" && f.type !== "selfFill" && (
                    <button
                      type="button"
                      onClick={() => onEdit(f.id)}
                      className="rounded-full border-2 border-slate-300 px-3 py-1 text-sm font-semibold text-slate-800"
                    >
                      ✏ {t.ui.edit}
                    </button>
                  )}
                </div>
                {f.type === "selfFill" ? (
                  <div className="rounded-lg bg-brand-50 px-3 py-2 text-brand-900">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{t.ui.selfFill}</span>
                      <span
                        className={
                          v?.selfFilled
                            ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                            : "rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
                        }
                      >
                        {v?.selfFilled ? t.ui.selfFilledDone : t.ui.selfFillPending}
                      </span>
                    </div>
                    {ft.find && (
                      <p className="mt-1 text-sm">
                        📖 {t.ui.findItIn}: {ft.find}
                      </p>
                    )}
                    {f.copyBoxes?.length ? <p className="mt-1 text-sm font-semibold text-amber-900">↳ {t.ui.alsoWriteHere}</p> : null}
                  </div>
                ) : isInfo ? (
                  <p className="text-slate-700">
                    {f.id === "signature" ? `✍ ${t.ui.signHere}` : f.id === "bankUse" ? `⬜ ${t.ui.leaveBlank}` : ft.question}
                  </p>
                ) : v ? (
                  <>
                    {f.cellGroups ? (
                      <CellBoxes value={v.value} groups={f.cellGroups} />
                    ) : (
                      <div className="whitespace-pre-line break-words font-mono text-2xl font-bold tracking-wider">{v.display}</div>
                    )}
                    {f.copyBoxes?.length ? <p className="mt-1 text-sm font-semibold text-amber-900">↳ {t.ui.alsoWriteHere}</p> : null}
                  </>
                ) : (
                  <p className="text-slate-600">— {t.ui.notFilled}</p>
                )}
              </li>
            );
          })}
        </ol>

        <p className="flex items-start gap-2 text-base text-slate-700">
          <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {t.ui.privacy}
        </p>
      </div>

      {zoom && (
        <SlipZoom form={form} answers={flow.answers} focusId={zoom.focus} numbered onClose={closeZoom} />
      )}
    </main>
  );
}
