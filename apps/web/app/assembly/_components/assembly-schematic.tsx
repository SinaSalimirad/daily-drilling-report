import type { WellboreRecord } from "@daily-drilling-report/validations";
import { Layers } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { WellSchematic } from "@/app/wellbore/_components/geometry";
import { sectionColors } from "@/app/wellbore/_lib/geometry";
import { label } from "@/app/wellbore/_lib/grid";
import { toRow } from "@/app/wellbore/_lib/model";
import { card, heading, identify } from "@/components/equipment/geometry";
import { fmt, type Result, toolName } from "@/lib/equipment";
import type { Tool } from "@/types/equipment.type";

const toolColors: Record<Tool["tool"], string> = {
  drill_pipe: "#475569",
  heavy_weight_drill_pipe: "#334e80",
  drill_collar: "#1d4ed8",
  drill_bit: "#be123c",
  mud_motor: "#047857",
  stabilizer: "#b45309",
  mwd: "#7c3aed",
  lwd: "#a21caf",
  drilling_jar: "#0e7490",
  reamer: "#c2410c",
  crossover_sub: "#4f46e5",
  float_sub: "#0f766e",
  bit_sub: "#9d174d",
  other: "#57534e",
};

type Assembly = Result["assembly"];
type Position = Assembly["positions"][number];

function overlap(part: Position, section: WellboreRecord) {
  const { topFt, bottomFt } = part;
  const { top_md, bottom_md } = section;
  if (
    topFt === null ||
    bottomFt === null ||
    top_md === null ||
    bottom_md === null
  )
    return null;
  const start = Math.max(topFt, top_md);
  const end = Math.min(bottomFt, bottom_md);
  if (end <= start) return null;
  return {
    top: (start - topFt) / (bottomFt - topFt),
    height: (end - start) / (bottomFt - topFt),
  };
}

// Mirror each wall around the centerline. All diameters share one horizontal scale.
function Walls({
  od,
  bore,
  scale,
  color,
  kind,
  top = 0,
  height = 1,
}: {
  od: number | null;
  bore: number | null;
  scale: number;
  color: string;
  kind: "tool" | "casing" | "open_hole";
  top?: number;
  height?: number;
}) {
  const open = kind === "open_hole";
  const diameter = open ? bore : (od ?? bore);
  if (!diameter) return null;
  const known = !open && od !== null && bore !== null && od > bore;
  return (["left", "right"] as const).map((side) => (
    <span
      key={side}
      className="absolute"
      style={{
        [side]: `${50 - diameter * scale}%`,
        top: `${top * 100}%`,
        height: `${height * 100}%`,
        color,
        width: known ? `${(od - bore) * scale}%` : 0,
        borderWidth: known ? (kind === "tool" ? 2 : 1) : "0 0 0 2px",
        borderStyle: open ? "dashed" : "solid",
        background:
          known && kind === "casing"
            ? `repeating-linear-gradient(${side === "left" ? 45 : -45}deg, currentColor 0 1px, transparent 1px 5px), ${color}18`
            : undefined,
      }}
    />
  ));
}

export function AssemblySchematic({
  parts,
  tools,
  active,
  choose,
  sections,
  failed,
}: {
  parts: Position[];
  tools: Tool[];
  active: string;
  choose: (id: string) => void;
  sections?: WellboreRecord[];
  failed: boolean;
}) {
  const hatch = useId();
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = viewport.current;
    if (!active || !panel) return;
    const target = panel.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!target) return;
    const top = target.offsetTop;
    const bottom = top + target.offsetHeight;
    if (top < panel.scrollTop) panel.scrollTop = top;
    else if (bottom > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = bottom - panel.clientHeight;
  }, [active]);
  const selected = (p: Position) => p.id === active || p.assemblyId === active;
  const overlay = parts.flatMap((p) => {
    if (!p.odIn || p.topFt === null || p.bottomFt === null) return [];
    return [
      {
        id: p.id,
        top: p.topFt,
        bottom: p.bottomFt,
        od: p.odIn,
        bore: p.idIn,
        color: toolColors[p.tool],
        name: `${identify(tools, p.id)} · ${fmt(p.topFt)}–${fmt(p.bottomFt)} ft`,
        selected: selected(p),
      },
    ];
  });
  const layers = (sections ?? []).map((section) => {
    const spans = parts.map((p) => overlap(p, section));
    return {
      section,
      spans,
      match: spans.some((span, i) => span && selected(parts[i])),
    };
  });
  const maxDiameter = Math.max(
    1,
    ...parts.map((p) => p.odIn ?? 0),
    ...layers.map(({ section, spans }) =>
      spans.some(Boolean)
        ? ((section.section_type === "open_hole"
            ? section.inner_diameter
            : (section.outer_diameter ?? section.inner_diameter)) ?? 0)
        : 0,
    ),
  );
  const scale = 46 / maxDiameter;
  const longest = Math.max(0, ...parts.map((p) => p.lengthFt ?? 0)) || 1;
  return (
    <aside className="grid min-w-0 items-start gap-4 md:max-lg:grid-cols-2">
      {!!sections?.length && (
        <WellSchematic
          rows={sections.map(toRow)}
          hatch={hatch}
          parts={overlay}
          choosePart={choose}
        >
          {parts.length > 0 && (
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
              Preview from 0 ft · See{" "}
              <Link className="underline" href="/drill-string">
                Drill string
              </Link>{" "}
              for actual placement.
              {parts.some((p) => p.lengthFt === null)
                ? " Complete missing lengths to position subsequent tools."
                : parts.some((p) => !p.odIn)
                  ? " Enter OD to draw each tool."
                  : null}
            </p>
          )}
        </WellSchematic>
      )}
      <section className={card}>
        <header className={heading}>
          <h2 className="flex items-center gap-2 font-semibold">
            <Layers className="size-4 text-emerald-800" />
            Assembly detail
          </h2>
        </header>
        {parts.length ? (
          <>
            <div className="flex justify-between border-y bg-zinc-50 px-3 py-2 text-xs text-muted-foreground">
              <span>Preview MD (ft)</span>
              <span>OD / ID / Wall (in)</span>
            </div>
            <div
              ref={viewport}
              className="relative max-h-[55vh] overflow-y-auto"
            >
              {parts.map((p, i) => {
                const color = toolColors[p.tool];
                const wall =
                  p.odIn !== null && p.idIn !== null
                    ? (p.odIn - p.idIn) / 2
                    : null;
                const name = identify(tools, p.id);
                const ratio = (p.lengthFt ?? 0) / longest;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected(p)}
                    onClick={() => choose(p.id)}
                    className="grid w-full cursor-pointer grid-cols-[64px_34%_minmax(0,1fr)] items-stretch gap-2 px-2 text-left text-xs tabular-nums hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-inset"
                    style={{
                      minHeight: 86 + 68 * ratio,
                      backgroundColor: selected(p) ? `${color}0d` : undefined,
                      boxShadow: selected(p)
                        ? `inset 3px 0 ${color}`
                        : undefined,
                    }}
                  >
                    <span className="flex flex-col justify-between py-1 text-right text-[11px] wrap-anywhere text-muted-foreground">
                      <span>{fmt(p.topFt)}</span>
                      <span>{fmt(p.bottomFt)}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="relative border-t border-dashed border-slate-200"
                    >
                      <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-slate-300" />
                      {layers.map(({ section, spans }) => {
                        const span = spans[i];
                        return (
                          span && (
                            <Walls
                              key={section.id}
                              {...span}
                              scale={scale}
                              kind={
                                section.section_type === "open_hole"
                                  ? "open_hole"
                                  : "casing"
                              }
                              od={section.outer_diameter}
                              bore={section.inner_diameter}
                              color={sectionColors[section.section_type]}
                            />
                          )
                        );
                      })}
                      <Walls
                        kind="tool"
                        od={p.odIn}
                        bore={p.odIn ? p.idIn : null}
                        scale={scale}
                        color={color}
                      />
                    </span>
                    <span className="flex min-w-0 flex-col justify-center gap-1 border-t border-zinc-100 py-2">
                      <span
                        className="font-semibold wrap-anywhere"
                        style={{ color }}
                      >
                        {i + 1}. {name}
                      </span>
                      {p.id !== p.assemblyId && (
                        <span className="text-muted-foreground">
                          {toolName(p.tool)}
                        </span>
                      )}
                      <span className="text-[11px]">
                        {fmt(p.odIn)} / {fmt(p.idIn)} / {fmt(wall)}
                      </span>
                      <span className="h-1.5 rounded-full bg-zinc-100">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            backgroundColor: color,
                            width: `${100 * ratio}%`,
                          }}
                        />
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {fmt(p.lengthFt)} ft
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="border-t p-3 text-xs text-muted-foreground">
              Bars compare lengths. Short tools are enlarged.
            </p>
          </>
        ) : (
          <p className="border-t p-4 text-sm text-muted-foreground">
            Add a tool to draw the assembly.
          </p>
        )}
      </section>
      <section className={card}>
        <header className={heading}>
          <h2 className="font-semibold">Wellbore sections</h2>
          <Link
            className="text-xs text-emerald-800 hover:underline"
            href="/wellbore"
          >
            Wellbore ↗
          </Link>
        </header>
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          {failed
            ? "Could not load wellbore sections."
            : !sections
              ? "Loading sections…"
              : !sections.length
                ? "Save sections in Wellbore to see them here."
                : !parts.length
                  ? "Saved sections · MD (ft)"
                  : parts.some((p) => selected(p) && p.bottomFt === null)
                    ? "Complete missing lengths to position the selected tool."
                    : layers.some((layer) => layer.match)
                      ? "Highlighted sections overlap the selection in the surface preview."
                      : "No section matches the selected depth interval."}
        </p>
        <ul className="divide-y">
          {layers.map(({ section, match }) => {
            const color = sectionColors[section.section_type];
            return (
              <li
                key={section.id}
                className="flex flex-wrap items-center justify-between gap-1 px-4 py-3 text-xs"
                style={
                  match
                    ? {
                        backgroundColor: `${color}0d`,
                        boxShadow: `inset 3px 0 ${color}`,
                      }
                    : undefined
                }
              >
                <span className="font-semibold" style={{ color }}>
                  {label(section.section_type)}
                </span>
                <span className="tabular-nums">
                  {fmt(section.top_md)}–{fmt(section.bottom_md)} ft
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
