// A value shown as one character per box, grouped like the form's cells.
//   29/11/2026 with groups [2 Day][2 Month][4 Year]  →  [2][9]  [1][1]  [2][0][2][6]

import { useT } from "../i18n";

export type CellGroup = { size: number; labelHi: string; labelEn?: string };

interface Props {
  value: string;
  groups: CellGroup[];
}

/** Characters that go into cells: drop separators like "/" and spaces. */
export function cellChars(value: string): string[] {
  return [...value.replace(/[^0-9A-Za-z]/g, "")];
}

export function CellBoxes({ value, groups }: Props) {
  const { lang } = useT();
  const chars = cellChars(value);
  let i = 0;
  return (
    <div className="flex flex-wrap items-start gap-3">
      {groups.map((g, gi) => {
        const part = chars.slice(i, i + g.size);
        i += g.size;
        return (
          <div key={gi} className="flex flex-col items-center gap-1">
            <div className="flex">
              {Array.from({ length: g.size }, (_, k) => (
                <span
                  key={k}
                  className="-ml-[2px] flex h-11 w-9 items-center justify-center border-2 border-slate-700 bg-white font-mono text-2xl font-bold text-slate-900 first:ml-0"
                >
                  {part[k] ?? ""}
                </span>
              ))}
            </div>
            <span className="text-sm font-semibold text-slate-800">
              {lang === "en" && g.labelEn ? g.labelEn : g.labelHi}
            </span>
          </div>
        );
      })}
    </div>
  );
}
