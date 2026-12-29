import { Maximize, Minus, Plus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function DiagramView({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const [zoom, setZoom] = useState(1);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    moved: boolean;
  } | null>(null);
  if (!enabled) return children;
  function resize(next: number) {
    const el = panel.current;
    if (!el) return;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    setZoom(next);
    requestAnimationFrame(() => {
      el.scrollLeft = next === 1 ? 0 : x * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = next === 1 ? 0 : y * el.scrollHeight - el.clientHeight / 2;
    });
  }
  return (
    <>
      <div className="mt-3 flex items-center justify-end gap-1">
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label="Zoom out"
          disabled={zoom === 1}
          onClick={() => resize(Math.max(1, zoom / 2))}
        >
          <Minus />
        </Button>
        <span className="text-xs tabular-nums">{zoom * 100}%</span>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label="Zoom in"
          disabled={zoom === 8}
          onClick={() => resize(zoom * 2)}
        >
          <Plus />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label="Reset view"
          onClick={() => resize(1)}
        >
          <Maximize />
        </Button>
      </div>
      <div
        ref={panel}
        className="mt-2 max-h-[72vh] select-none overflow-auto rounded-lg border bg-slate-50/50"
        style={{ cursor: zoom > 1 ? "grab" : undefined }}
        onPointerDown={(e) => {
          drag.current = null;
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            top: e.currentTarget.scrollTop,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !(e.buttons & 1)) return;
          const el = e.currentTarget;
          const dx = d.x - e.clientX,
            dy = d.y - e.clientY;
          if (!d.moved && Math.hypot(dx, dy) < 5) return;
          if (
            el.scrollHeight <= el.clientHeight &&
            el.scrollWidth <= el.clientWidth
          )
            return;
          d.moved = true;
          el.setPointerCapture(e.pointerId);
          el.scrollLeft = d.left + dx;
          el.scrollTop = d.top + dy;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (e.detail && drag.current?.moved) e.stopPropagation();
          drag.current = null;
        }}
      >
        <div style={{ width: `${zoom * 100}%` }}>{children}</div>
      </div>
    </>
  );
}
