// The value to copy onto paper — big, clear block letters (or one character per box).

import { CellBoxes } from "./CellBoxes";

interface Props {
  value: string;
  caption?: string;
  tone?: "pending" | "done";
  /** Show as separate boxes, matching the form's cells (e.g. date DD MM YYYY) */
  cellGroups?: Array<{ size: number; labelHi: string }>;
}

export function CopyCard({ value, caption, tone = "pending", cellGroups }: Props) {
  return (
    <div
      className={[
        "rounded-xl border-2 px-4 py-3",
        tone === "done" ? "border-emerald-500 bg-emerald-50" : "border-amber-400 bg-amber-50",
      ].join(" ")}
    >
      {caption && <div className="mb-1 text-xs font-semibold text-slate-600">{caption}</div>}
      {cellGroups ? (
        <div className="pt-1">
          <CellBoxes value={value} groups={cellGroups} />
        </div>
      ) : (
        <div className="whitespace-pre-line break-words font-mono text-2xl font-bold tracking-wider text-slate-900">
          {value}
        </div>
      )}
    </div>
  );
}
