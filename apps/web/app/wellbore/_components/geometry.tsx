import { Layers } from "lucide-react";
import { useId } from "react";
import { DiagramView } from "@/components/equipment/diagram-view";
import { ToolBody } from "@/components/equipment/tool-body";
import type { ToolKind } from "@/types/equipment.type";
import { measurement, sectionColors } from "../_lib/geometry";
import { label } from "../_lib/grid";
import type { GeometryProps } from "../_types/grid";
import { DepthComparison } from "./depth-comparison";

export function Geometry({ rows, active, choose }: GeometryProps) {
  const hatch = useId();
  const current = rows.find((r) => r.id === active) ?? rows[0];
  return (
    <aside className="grid min-w-0 items-start gap-4 md:max-lg:grid-cols-2">
      <WellSchematic
        rows={rows}
        hatch={hatch}
        active={current?.id}
        choose={choose}
      />
      <DepthComparison
        rows={rows}
        active={current?.id}
        choose={(id) => {
          choose(id);
          document
            .getElementById(`${hatch}-${id}`)
            ?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      />
    </aside>
  );
}

function selectionProps(
  id: string,
  selected: boolean,
  choose?: GeometryProps["choose"],
) {
  if (!choose) return {};
  return {
    role: "button",
    tabIndex: 0,
    "aria-pressed": selected,
    className: "cursor-pointer hover:brightness-75",
    onClick: () => choose(id),
    onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        choose(id);
      }
    },
  };
}

type OverlayPart = {
  groupId: string;
  id: string;
  top: number;
  bottom: number;
  od: number;
  kind: ToolKind;
  label: string;
  color: string;
  name: string;
  selected: boolean;
};

export function WellSchematic({
  rows,
  hatch,
  active,
  choose,
  parts = [],
  view = "well",
  showWellbore = true,
  controls,
  choosePart,
  children,
}: {
  rows: GeometryProps["rows"];
  hatch: string;
  active?: string;
  choose?: GeometryProps["choose"];
  parts?: OverlayPart[];
  view?: "well" | "assembly" | "string" | "bha";
  showWellbore?: boolean;
  controls?: React.ReactNode;
  choosePart?: (id: string) => void;
  children?: React.ReactNode;
}) {
  const stringView = view === "string" || view === "bha";
  const focus = view === "bha" && parts.length > 0;
  const start = focus ? parts[0].top : 0;
  const end = focus ? parts[parts.length - 1].bottom : Infinity;
  const intervals = rows.flatMap((row) => {
    const top = measurement(row.top_md);
    const bottom = measurement(row.bottom_md);
    const od =
      row.section_type === "open_hole" ? null : measurement(row.outer_diameter);
    const id = measurement(row.inner_diameter);
    const diameter = od || id;
    const thickness = od && id && od > id ? (od - id) / 2 : null;
    return top !== null &&
      bottom !== null &&
      bottom > top &&
      bottom > start &&
      top < end &&
      diameter
      ? [{ row, top, bottom, diameter, thickness }]
      : [];
  });
  // Visibility controls only the drawing. Keep the same depth and diameter domains.
  const visibleIntervals = showWellbore ? intervals : [];
  const types = [
    ...new Set(visibleIntervals.map(({ row }) => row.section_type)),
  ];
  const total = focus
    ? end
    : Math.max(
        1,
        ...intervals.map((i) => i.bottom),
        ...parts.map((p) => p.bottom),
      );
  const width = Math.max(
    1,
    ...intervals.map((i) => i.diameter),
    ...parts.map((p) => p.od),
  );
  const assembly = parts.length > 0;
  const center = assembly ? 129 : 150;
  const scale = (assembly ? 60 : 76) / width;
  // Expand each short tool and map the casing and depth axis through the same intervals.
  const extra = assembly ? 38 : 0;
  const span = assembly ? Math.max(180, 465 - extra * parts.length) : 364;
  const height = span + extra * parts.length;
  const depthY = (depth: number) =>
    36 +
    span * ((depth - start) / (total - start)) +
    (extra
      ? extra *
        parts.reduce(
          (sum, p) =>
            sum +
            Math.max(0, Math.min(1, (depth - p.top) / (p.bottom - p.top))),
          0,
        )
      : 0);
  // Adjacent parts share a depth. Keep component joints even when the tool label is grouped.
  const joints = new Set(parts.flatMap((part) => [part.top, part.bottom]));
  const ticks = assembly
    ? [...new Set([start, ...joints, total])].sort((a, b) => a - b)
    : Array.from({ length: 9 }, (_, i) => (total * i) / 8);
  const selectedEnds = new Set(
    parts
      .filter((part) => part.selected)
      .flatMap((part) => [part.top, part.bottom]),
  );
  let lastTick = -Infinity;
  const axis = ticks.map((depth, index) => {
    const y = depthY(depth);
    const limit = 36 + height - (ticks.length - index - 1) * 16;
    const label = Math.min(limit, Math.max(y, lastTick + 16));
    lastTick = label;
    return { depth, y, label };
  });
  // Group by parent ID so two adjacent tools of the same type stay distinct.
  const groups = new Map<string, OverlayPart>();
  for (const part of parts) {
    const group = groups.get(part.groupId);
    if (group) {
      group.bottom = part.bottom;
      group.selected ||= part.selected;
    } else {
      groups.set(part.groupId, { ...part });
    }
  }
  const callouts = Array.from(groups.values(), (part) => {
    const start = depthY(part.top);
    const end = depthY(part.bottom);
    return { part, id: part.groupId, start, end, y: (start + end) / 2 };
  });
  const labels = assembly
    ? callouts
    : intervals.map(({ row, bottom }) => ({ id: row.id, y: depthY(bottom) }));
  const labelY = new Map<string, number>();
  const spacing = Math.min(18, height / Math.max(1, labels.length - 1));
  let previous = 36 - spacing;
  labels
    .sort((a, b) => a.y - b.y)
    .forEach(({ id, y }, index) => {
      const limit = 36 + height - (labels.length - index - 1) * spacing;
      previous = Math.min(limit, Math.max(previous + spacing, y));
      labelY.set(id, previous);
    });
  return (
    <div className="rounded-xl border bg-background p-4 shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Layers className="size-4 text-emerald-800" />
          {stringView
            ? "String schematic"
            : view === "assembly"
              ? "Assembly detail"
              : "Well schematic"}
        </h2>
        {controls}
      </header>
      {visibleIntervals.length || assembly ? (
        <>
          <DiagramView enabled={assembly}>
            <svg
              viewBox={`0 0 360 ${height + 60}`}
              aria-label={
                stringView && assembly
                  ? "Submerged drill string"
                  : assembly
                    ? visibleIntervals.length
                      ? "Assembly tools and wellbore sections"
                      : "Assembly tools"
                    : "Section depths, diameters and wall thicknesses"
              }
              className={
                assembly
                  ? "block w-full tabular-nums"
                  : "mx-auto mt-3 max-h-[32rem] w-full rounded-lg border bg-slate-50/60 tabular-nums"
              }
            >
              <defs>
                {types.map((type) => (
                  <pattern
                    key={type}
                    id={hatch + type}
                    width="6"
                    height="6"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M-1 1L1 -1M0 6L6 0M5 7L7 5"
                      stroke={sectionColors[type]}
                      strokeWidth="1.4"
                    />
                  </pattern>
                ))}
              </defs>
              <g fontSize="11" fill="#475569" fontWeight="600">
                <text x="54" y="19" textAnchor="end">
                  MD (ft)
                </text>
                {assembly ? (
                  <text x="215" y="19">
                    {stringView ? "String intervals" : "Assembly tools"}
                  </text>
                ) : (
                  <>
                    <text x="297" y="19" textAnchor="end">
                      Ø (in)
                    </text>
                    <text x="352" y="19" textAnchor="end">
                      Wall (in)
                    </text>
                  </>
                )}
              </g>
              <path
                d={`M62 36v${height}M${center} 36v${height}`}
                stroke="#94a3b8"
                strokeDasharray="4 4"
              />
              {axis.map(({ depth, y, label }) => {
                const selected = selectedEnds.has(depth);
                const value = String(Number(depth.toFixed(assembly ? 4 : 2)));
                return (
                  <g key={depth} transform={`translate(0 ${y})`}>
                    <path
                      d={assembly ? "M62 0H192" : "M62 0H348"}
                      stroke={
                        selected
                          ? "#059669"
                          : depth === start
                            ? "#94a3b8"
                            : assembly
                              ? "#cbd5e1"
                              : "#e2e8f0"
                      }
                      strokeDasharray={
                        assembly && depth !== start ? "3 2" : undefined
                      }
                    />
                    <path
                      d={`M54 ${label - y}L62 0`}
                      stroke={selected ? "#047857" : "#94a3b8"}
                    />
                    {assembly && joints.has(depth) && (
                      <circle
                        cx="62"
                        r="2"
                        fill={selected ? "#047857" : "#64748b"}
                      />
                    )}
                    <text
                      x="51"
                      y={label - y + 4}
                      textAnchor="end"
                      fontSize="11"
                      textLength={value.length > 7 ? 48 : undefined}
                      lengthAdjust="spacingAndGlyphs"
                      fontWeight={selected ? 700 : undefined}
                      fill={selected ? "#047857" : "#64748b"}
                    >
                      {value}
                    </text>
                  </g>
                );
              })}
              {visibleIntervals
                .sort((a, b) => b.diameter - a.diameter)
                .map(({ row, top, bottom, diameter, thickness }) => {
                  const open = row.section_type === "open_hole";
                  // Expand the hatching outward, keeping the bore and measured values unchanged.
                  const scaledWall = (thickness ?? 0) * 2 * scale;
                  const wall = open ? 0 : Math.max(8, scaledWall + 2);
                  const radius = diameter * scale + (wall - scaledWall);
                  const shoe = open || bottom > end ? 0 : 6;
                  const wallLabel =
                    thickness === null ? "—" : Number(thickness.toFixed(5));
                  const y = depthY(Math.max(start, top));
                  const height = depthY(Math.min(end, bottom)) - y;
                  const bottomY = y + height;
                  const tick = labelY.get(row.id) ?? bottomY;
                  const selected = row.id === active;
                  const name = `${label(row.section_type)} · ${diameter} in${thickness === null ? "" : ` · Wall ${wallLabel} in`} · ${top}–${bottom} ft`;
                  return (
                    <g
                      key={row.id}
                      id={`${hatch}-${row.id}`}
                      aria-label={name}
                      color={sectionColors[row.section_type]}
                      {...selectionProps(row.id, selected, choose)}
                    >
                      <title>{name}</title>
                      {[-1, 1].map((side) => (
                        <g
                          key={side}
                          transform={`translate(${center + side * radius} ${y}) scale(${side} 1)`}
                        >
                          <path
                            d={`M0 0V${height}`}
                            stroke="transparent"
                            strokeWidth="22"
                          />
                          {open ? (
                            <path
                              d={`M0 0V${height}`}
                              stroke="currentColor"
                              strokeDasharray="5 4"
                              strokeWidth={selected ? 3.5 : 2.5}
                            />
                          ) : (
                            <>
                              <rect
                                x={-wall}
                                width={wall}
                                height={height}
                                fill="currentColor"
                                fillOpacity={selected ? 0.22 : 0.1}
                              />
                              <rect
                                x={-wall}
                                width={wall}
                                height={height}
                                fill={`url(#${hatch}${row.section_type})`}
                                stroke="currentColor"
                                strokeWidth={selected ? 1.25 : 0.9}
                              />
                              <path
                                d={`M0 ${height}h${shoe}l-${shoe} -${Math.min(8, height)}Z`}
                                fill="currentColor"
                              />
                            </>
                          )}
                        </g>
                      ))}
                      {!assembly && (
                        <g
                          transform={`translate(0 ${tick})`}
                          fill="currentColor"
                        >
                          <path
                            d={`M${center + radius + shoe} ${bottomY - tick}H238L246 0`}
                            fill="none"
                            stroke="currentColor"
                            strokeDasharray="2 3"
                          />
                          {selected && (
                            <circle
                              cx="246"
                              r="5"
                              stroke="currentColor"
                              fill="none"
                            />
                          )}
                          <circle cx="246" r="2.5" />
                          <text
                            x="297"
                            y="4"
                            textAnchor="end"
                            fontSize="12"
                            fontWeight={selected ? 700 : 500}
                          >
                            {diameter}
                            <tspan x="352">{wallLabel}</tspan>
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              {parts.map((part) => {
                const y = depthY(part.top);
                const h = depthY(part.bottom) - y;
                const radius = part.od * scale;
                return (
                  <g
                    key={part.id}
                    aria-label={part.name}
                    color={part.color}
                    {...selectionProps(part.id, part.selected, choosePart)}
                  >
                    <title>{part.name}</title>
                    {part.selected && (
                      <rect
                        x={center - radius - 4}
                        y={y}
                        width={radius * 2 + 8}
                        height={h}
                        rx={3}
                        fill="currentColor"
                        fillOpacity={0.13}
                        stroke="currentColor"
                        strokeWidth={1.4}
                        pointerEvents="none"
                      />
                    )}
                    <g
                      transform={`translate(${center - radius} ${y}) scale(${(radius * 2) / 100} ${h / 120})`}
                    >
                      <rect width="100" height="120" fill="transparent" />
                      <ToolBody kind={part.kind} />
                    </g>
                    {part.selected && part.groupId !== part.id && (
                      <path
                        d={`M${center - radius - 9} ${y + h / 2 - 3}l5 3 -5 3Z`}
                        fill="currentColor"
                      />
                    )}
                  </g>
                );
              })}
              {callouts.map(({ part, id, start, end, y }) => {
                const tick = labelY.get(id) ?? y;
                const grouped = part.id !== id;
                const anchor = grouped ? 197 : center + part.od * scale * 0.8;
                const text = Array.from(part.label);
                const caption =
                  text.length > 26
                    ? `${text.slice(0, 25).join("")}…`
                    : part.label;
                return (
                  <g
                    key={`label-${id}`}
                    color={part.color}
                    aria-label={grouped ? part.label : undefined}
                    {...(grouped
                      ? selectionProps(id, part.selected, choosePart)
                      : {
                          className: "cursor-pointer",
                          onClick: () => choosePart?.(id),
                        })}
                  >
                    <title>{grouped ? part.label : part.name}</title>
                    {grouped && (
                      <path
                        d={`M191 ${start}H197V${end}H191`}
                        stroke="currentColor"
                        strokeWidth="1.5"
                        fill="none"
                      />
                    )}
                    <path
                      d={`M${anchor} ${y} H${grouped ? 197 : 191} L205 ${tick} H212`}
                      stroke="#475569"
                      strokeWidth="1"
                      fill="none"
                    />
                    <circle
                      cx={anchor}
                      cy={y}
                      r="2"
                      fill="white"
                      stroke="#334155"
                    />
                    <g transform={`translate(215 ${tick})`}>
                      <rect
                        x="-7"
                        y="-8"
                        width="149"
                        height="16"
                        rx="4"
                        fill="currentColor"
                        fillOpacity={part.selected ? 0.12 : 0}
                      />
                      <circle r="3.5" fill="currentColor" />
                      <text
                        x="8"
                        y="4"
                        fontSize="11"
                        textLength={text.length > 20 ? 130 : undefined}
                        lengthAdjust="spacingAndGlyphs"
                        fill={part.selected ? "currentColor" : "#172033"}
                        fontWeight={part.selected ? 700 : 550}
                      >
                        {caption}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </DiagramView>
          {types.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {types.map((type) => (
                <li key={type} className="flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: sectionColors[type] }}
                  />
                  {label(type)}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          {stringView
            ? "Enter bit depth and tool diameters to see the submerged string."
            : view === "assembly"
              ? "Add a tool with length and OD to preview the assembly."
              : "Enter top and bottom depths and a diameter to preview the well."}
        </p>
      )}
      {children}
    </div>
  );
}
