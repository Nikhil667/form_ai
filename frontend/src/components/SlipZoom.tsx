// Full-screen slip viewer for phones: pinch to zoom, drag to move, double-tap to zoom,
// +/− buttons for people who find pinching hard. Opens zoomed in on one field.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Answer, FormDef } from "../types";
import { SlipViewer } from "./SlipViewer";
import { XIcon } from "./icons";
import { useT } from "../i18n";

interface Props {
  form: FormDef;
  answers: Record<string, Answer>;
  /** Field to zoom in on when opening (null = whole slip) */
  focusId: string | null;
  numbered?: boolean;
  onClose: () => void;
}

interface View {
  s: number; // scale
  x: number; // translate, px
  y: number;
}

const MIN = 1;
const MAX = 6;
const clampScale = (s: number) => Math.min(MAX, Math.max(MIN, s));

export function SlipZoom({ form, answers, focusId, numbered, onClose }: Props) {
  const { t } = useT();
  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ cw: 0, ch: 0, w: 0, h: 0 }); // container + fitted content size
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, lastTap: 0, lastTapX: 0, lastTapY: 0 });

  /** Keep the slip on screen: centre it when smaller than the screen, else no empty edges. */
  const clamp = useCallback(
    (v: View): View => {
      const { cw, ch, w, h } = size;
      const sw = w * v.s;
      const sh = h * v.s;
      const x = sw <= cw ? (cw - sw) / 2 : Math.min(0, Math.max(cw - sw, v.x));
      const y = sh <= ch ? (ch - sh) / 2 : Math.min(0, Math.max(ch - sh, v.y));
      return { s: v.s, x, y };
    },
    [size],
  );

  /** Zoom to scale `s`, keeping the screen point (px, py) fixed. */
  const zoomAt = useCallback(
    (s: number, px: number, py: number, from: View) => {
      const ns = clampScale(s);
      const cx = (px - from.x) / from.s; // content point under the finger
      const cy = (py - from.y) / from.s;
      return clamp({ s: ns, x: px - cx * ns, y: py - cy * ns });
    },
    [clamp],
  );

  // Measure the screen area and fit the slip inside it (works in portrait and landscape).
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const w = Math.min(cw, ch / form.aspect);
      setSize({ cw, ch, w, h: w * form.aspect });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [form.aspect]);

  // Initial view: zoomed in on the focused field (or the whole slip).
  useEffect(() => {
    if (!size.w) return;
    const box = form.fields.find((f) => f.id === focusId)?.box;
    if (!box) {
      setView(clamp({ s: 1, x: 0, y: 0 }));
      return;
    }
    const s = clampScale(Math.min((0.8 * size.cw) / (box.w * size.w), (0.5 * size.ch) / (box.h * size.h), 4));
    const bx = (box.x + box.w / 2) * size.w;
    const by = (box.y + box.h / 2) * size.h;
    setView(clamp({ s, x: size.cw / 2 - bx * s, y: size.ch / 2 - by * s }));
  }, [size, focusId, form.fields, clamp]);

  // Phone back button closes the viewer instead of leaving the app.
  useEffect(() => {
    history.pushState({ slipZoom: true }, "");
    const onPop = () => onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && history.back();
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const close = () => history.back(); // triggers popstate → onClose

  const local = (e: { clientX: number; clientY: number }) => {
    const r = areaRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    gesture.current.moved = false;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = local(e);
    const pts = [...pointers.current.entries()];

    if (pts.length === 1) {
      const dx = now.x - prev.x;
      const dy = now.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) gesture.current.moved = true;
      setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (pts.length === 2) {
      const other = pts.find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
      const d1 = Math.hypot(now.x - other.x, now.y - other.y);
      const m0 = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 };
      const m1 = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      gesture.current.moved = true;
      setView((v) => {
        const zoomed = d0 > 0 ? zoomAt(v.s * (d1 / d0), m0.x, m0.y, v) : v;
        return clamp({ ...zoomed, x: zoomed.x + (m1.x - m0.x), y: zoomed.y + (m1.y - m0.y) });
      });
    }
    pointers.current.set(e.pointerId, now);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (!p || gesture.current.moved || pointers.current.size > 0) return;
    // Double-tap: zoom in (or back out)
    const g = gesture.current;
    const t = Date.now();
    if (t - g.lastTap < 320 && Math.hypot(p.x - g.lastTapX, p.y - g.lastTapY) < 30) {
      setView((v) => zoomAt(v.s > 1.5 ? 1 : 2.5, p.x, p.y, v));
      g.lastTap = 0;
    } else {
      g.lastTap = t;
      g.lastTapX = p.x;
      g.lastTapY = p.y;
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    const p = local(e);
    setView((v) => zoomAt(v.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p.x, p.y, v));
  };

  const step = (factor: number) => setView((v) => zoomAt(v.s * factor, size.cw / 2, size.ch / 2, v));

  const roundBtn =
    "flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl font-bold text-slate-900 shadow-lg active:scale-95";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900" role="dialog" aria-modal="true">
      <div className="flex items-center gap-2 px-3 py-2 text-white">
        <p className="flex-1 text-sm opacity-80">{t.ui.zoomHint}</p>
        <button type="button" onClick={close} aria-label={t.ui.close} className="rounded-full bg-white/15 p-2 active:bg-white/25">
          <XIcon className="h-6 w-6" />
        </button>
      </div>

      <div
        ref={areaRef}
        className="relative flex-1 touch-none overflow-hidden select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        {size.w > 0 && (
          <div
            className="pointer-events-none absolute top-0 left-0 origin-top-left"
            style={{ width: size.w, transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
          >
            <SlipViewer form={form} answers={answers} activeId={focusId} numbered={numbered} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" className={roundBtn} onClick={() => step(1 / 1.5)} aria-label={t.ui.zoomOut}>
          −
        </button>
        <button
          type="button"
          className="rounded-full bg-white/15 px-4 py-2 text-white active:bg-white/25"
          onClick={() => setView(clamp({ s: 1, x: 0, y: 0 }))}
        >
          {t.ui.wholeSlip}
        </button>
        <button type="button" className={roundBtn} onClick={() => step(1.5)} aria-label={t.ui.zoomIn}>
          +
        </button>
      </div>
    </div>
  );
}
