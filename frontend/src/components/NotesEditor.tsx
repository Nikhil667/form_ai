// Tap-to-count cash notes, as an alternative (or correction) to saying them.

import { NOTE_VALUES, denominationTotal, type Denominations } from "../parsing/denominations";
import { formatINR } from "../parsing/amountToWords";
import { hi } from "../i18n/hi";

interface Props {
  notes: Denominations;
  amount: number | null;
  onChange: (notes: Denominations) => void;
  onCheck: () => void;
}

export function NotesEditor({ notes, amount, onChange, onCheck }: Props) {
  const total = denominationTotal(notes);
  const matches = amount !== null && total === amount;

  const set = (v: number, count: number) => onChange({ ...notes, [v]: Math.max(0, count) });

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
        {NOTE_VALUES.map((v) => {
          const c = notes[v] ?? 0;
          return (
            <div key={v} className="contents">
              <span className="w-14 rounded bg-emerald-100 px-2 py-1 text-center font-semibold text-emerald-900">₹{v}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="h-9 w-9 rounded-full border border-slate-300 text-xl leading-none active:bg-slate-100"
                  onClick={() => set(v, c - 1)}
                  aria-label={`₹${v} कम करें`}
                >
                  −
                </button>
                <span className="w-8 text-center text-lg font-bold">{c}</span>
                <button
                  type="button"
                  className="h-9 w-9 rounded-full border border-slate-300 text-xl leading-none active:bg-slate-100"
                  onClick={() => set(v, c + 1)}
                  aria-label={`₹${v} ज़्यादा करें`}
                >
                  +
                </button>
              </div>
              <span className="text-right tabular-nums text-slate-600">{c ? formatINR(v * c) : "—"}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <div>
          <div className="text-lg font-bold">
            {hi.ui.total}: ₹{formatINR(total)}
          </div>
          {amount !== null && (
            <div className={matches ? "text-sm text-emerald-700" : "text-sm text-red-700"}>
              {hi.ui.amountShouldBe}: ₹{formatINR(amount)} {matches ? "✓" : `(फ़र्क ₹${formatINR(Math.abs(amount - total))})`}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onCheck}
          disabled={total === 0}
          className="rounded-lg bg-brand-900 px-4 py-2 font-semibold text-white disabled:opacity-40"
        >
          {hi.ui.checkNotes}
        </button>
      </div>
    </div>
  );
}
