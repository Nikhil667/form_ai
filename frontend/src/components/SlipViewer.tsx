// The form image with boxes drawn on top:
//  - the current field glows yellow ("write here")
//  - its copy on the counterfoil gets a dashed outline ("write it here too")
//  - answered fields show the value in "handwriting", so the slip fills up as you go

import type { Answer, Box, FormDef, FormField } from "../types";
import { isVisible, valueFor, visibleFields } from "../engine/flow";
import { formatINR } from "../parsing/amountToWords";
import { cellChars } from "./CellBoxes";
import { useT } from "../i18n";

interface Props {
  form: FormDef;
  answers: Record<string, Answer>;
  activeId?: string | null;
  /** Zoom in on the active field (good on small phones) */
  zoom?: boolean;
  /** Show field numbers (review screen) */
  numbered?: boolean;
  /** Tap on the slip → open the full-screen viewer (with the tapped field, if any) */
  onOpen?: (fieldId: string | null) => void;
}

const pct = (n: number) => `${n * 100}%`;
const boxStyle = (b: Box) => ({ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) });

/**
 * Zoom so the box fills ~70% of the width (but stays fully visible vertically),
 * centred on the box. With origin top-left, a point p lands at (p + t) · z,
 * so t = 0.5/z − centre; clamped so no empty space shows at the edges.
 */
function zoomTransform(box: Box | undefined): string {
  if (!box) return "none";
  const z = Math.max(1, Math.min(2.6, 0.7 / box.w, 0.75 / box.h));
  if (z === 1) return "none";
  const clamp = (t: number) => Math.min(0, Math.max(1 / z - 1, t));
  const tx = clamp(0.5 / z - (box.x + box.w / 2));
  const ty = clamp(0.5 / z - (box.y + box.h / 2));
  return `scale(${z}) translate(${tx * 100}%, ${ty * 100}%)`;
}

function ValueText({ text, box, aspect, small }: { text: string; box: Box; aspect: number; small?: boolean }) {
  const lines = text.split("\n").length;
  // Box height in container-width units (cqw), then fit the text lines inside it.
  const boxHeightCqw = box.h * aspect * 100;
  const size = Math.min((boxHeightCqw / Math.max(lines, 1)) * 0.62, small ? 1.6 : 2.6);
  return (
    <span
      className="font-hand absolute inset-0 flex items-center overflow-hidden whitespace-pre-line px-[0.6cqw] leading-tight text-blue-800"
      style={{ fontSize: `${size}cqw` }}
    >
      {text}
    </span>
  );
}

/** One character centred in each equal-width cell of the box (e.g. date: 8 cells). */
function CellText({ chars, box, aspect }: { chars: string[]; box: Box; aspect: number }) {
  const boxHeightCqw = box.h * aspect * 100;
  const cellWidthCqw = (box.w * 100) / Math.max(chars.length, 1);
  const size = Math.min(boxHeightCqw * 0.75, cellWidthCqw * 1.05);
  return (
    <span className="font-hand absolute inset-0 flex text-blue-800">
      {chars.map((c, i) => (
        <span key={i} className="flex flex-1 items-center justify-center leading-none" style={{ fontSize: `${size}cqw` }}>
          {c}
        </span>
      ))}
    </span>
  );
}

export function SlipViewer({ form, answers, activeId, zoom = false, numbered = false, onOpen }: Props) {
  const { t } = useT();
  const active = form.fields.find((f) => f.id === activeId);
  const transform = zoom ? zoomTransform(active?.box) : "none";
  const visibleIds = visibleFields(form, answers).map((f) => f.id);
  const numberOf = (id: string) => visibleIds.indexOf(id) + 1;

  const renderBox = (f: FormField, box: Box, key: string, isCopy: boolean, number?: number) => {
    const isActive = f.id === activeId;
    const v = valueFor(form, f, answers);
    const showValue = v && v.display && f.type !== "info" && f.type !== "selfFill" && !f.noOverlay && !f.noteRows;
    return (
      <div
        key={key}
        data-field={f.id}
        title={f.labelEn}
        className={[
          "absolute rounded-[0.3cqw] transition-all duration-300",
          isActive && !isCopy ? "z-10 bg-amber-300/35 ring-[0.45cqw] ring-amber-500 animate-pulse" : "",
          isActive && isCopy ? "z-10 bg-amber-200/25 outline-[0.3cqw] outline-dashed outline-amber-500" : "",
        ].join(" ")}
        style={boxStyle(box)}
      >
        {/* Private fields (selfFill) draw nothing: the user writes them on paper. */}
        {showValue &&
          (f.cellGroups ? (
            <CellText chars={cellChars(v.value)} box={box} aspect={form.aspect} />
          ) : (
            <ValueText text={v.display} box={box} aspect={form.aspect} small={isCopy} />
          ))}
        {numbered && number !== undefined && !isCopy && (
          // Badge sits just left of the box, so it never covers the value.
          <span className="absolute top-1/2 -left-[2.5cqw] flex h-[2.2cqw] w-[2.2cqw] -translate-y-1/2 items-center justify-center rounded-full bg-brand-900 text-[1.3cqw] font-bold text-white shadow">
            {number}
          </span>
        )}
      </div>
    );
  };

  const open = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest("[data-field]")?.getAttribute("data-field") ?? null;
    onOpen?.(id);
  };

  return (
    <div
      className={[
        "relative w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
        onOpen ? "cursor-zoom-in" : "",
      ].join(" ")}
      style={{ containerType: "inline-size", aspectRatio: `${1 / form.aspect}` }}
      onClick={onOpen ? open : undefined}
      role={onOpen ? "button" : undefined}
      aria-label={onOpen ? t.ui.openZoom : undefined}
    >
      {onOpen && (
        // Top-left: blank space on the slip, so it never hides a value (bottom-right covered the total).
        <span className="pointer-events-none absolute top-1.5 left-1.5 z-20 rounded-full bg-slate-900/70 px-2 py-0.5 text-[11px] font-semibold text-white">
          {t.ui.zoomBadge}
        </span>
      )}
      <div
        className="absolute inset-0 origin-top-left transition-transform duration-500 ease-out"
        style={{ transform }}
      >
        <img src={form.image} alt={form.titleEn} className="block h-full w-full select-none" draggable={false} />
        {form.fields.map((f) =>
          f.box && isVisible(f, answers)
            ? [
                renderBox(f, f.box, f.id, false, numberOf(f.id)),
                ...(f.copyBoxes ?? []).map((b, j) => renderBox(f, b, `${f.id}-copy-${j}`, true)),
              ]
            : null,
        )}
        {/* Cash table: each note's count and amount in its own row */}
        {form.fields.map((f) => {
          const notes = answers[f.id]?.notes;
          if (!f.noteRows || !notes) return null;
          return f.noteRows.map((row) => {
            const count = notes[row.value];
            if (!count) return null;
            return [
              <span key={`${f.id}-${row.value}-c`} className="pointer-events-none absolute" style={boxStyle(row.count)}>
                <ValueText text={String(count)} box={row.count} aspect={form.aspect} />
              </span>,
              <span key={`${f.id}-${row.value}-a`} className="pointer-events-none absolute" style={boxStyle(row.amount)}>
                <ValueText text={formatINR(row.value * count)} box={row.amount} aspect={form.aspect} />
              </span>,
            ];
          });
        })}
      </div>
    </div>
  );
}
