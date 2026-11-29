// The value to copy onto paper — big, clear block letters (or one character per box).

import { CellBoxes, type CellGroup } from "./CellBoxes";

interface Props {
  value: string;
  caption?: string;
  /** Extra line under the value, e.g. "write the same on the receipt part too" */
  note?: string;
  tone?: "pending" | "done";
  /** Show as separate boxes, matching the form's cells (e.g. date DD MM YYYY) */
  cellGroups?: CellGroup[];
}

export function CopyCard({ value, caption, note, tone = "pending", cellGroups }: Props) {
  return (
    <div
      className={[
        "rounded-xl border-2 px-4 py-3",
        tone === "done" ? "border-emerald-500 bg-emerald-50" : "border-amber-400 bg-amber-50",
      ].join(" ")}
    >
      {caption && <div className="mb-1 text-sm font-semibold text-slate-800">{caption}</div>}
      {cellGroups ? (
        <div className="pt-1">
          <CellBoxes value={value} groups={cellGroups} />
        </div>
      ) : (
        <div className="whitespace-pre-line break-words font-mono text-2xl font-bold tracking-wider text-slate-900">
          {value}
        </div>
      )}
      {note && <div className="mt-2 text-sm font-semibold text-amber-900">{note}</div>}
    </div>
  );
}
