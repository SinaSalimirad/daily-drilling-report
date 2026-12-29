import { Layers } from "lucide-react";
import { useId } from "react";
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
  id: string;
  top: number;
  bottom: number;
  od: number;
  bore: number | null;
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
  choosePart,
  children,
}: {
  rows: GeometryProps["rows"];
  hatch: string;
  active?: string;
  choose?: GeometryProps["choose"];
  parts?: OverlayPart[];
  choosePart?: (id: string) => void;
  children?: React.ReactNode;
}) {
  const intervals = rows.flatMap((row) => {
    const top = measurement(row.top_md);
    const bottom = measurement(row.bottom_md);
    const od =
      row.section_type === "open_hole" ? null : measurement(row.outer_diameter);
    const id = measurement(row.inner_diameter);
    const diameter = od || id;
    const thickness = od && id && od > id ? (od - id) / 2 : null;
    return top !== null && bottom !== null && bottom > top && diameter
      ? [{ row, top, bottom, diameter, thickness }]
      : [];
  });
  const types = [...new Set(intervals.map(({ row }) => row.section_type))];
  const total = Math.max(
    1,
    ...intervals.map((i) => i.bottom),
    ...parts.map((p) => p.bottom),
  );
  const width = Math.max(
    1,
    ...intervals.map((i) => i.diameter),
    ...parts.map((p) => p.od),
  );
  // Reserve vertical space for labels when several sections end near the same depth.
  const labelY = new Map<string, number>();
  const spacing = Math.min(18, 364 / Math.max(1, intervals.length - 1));
  let previous = 36 - spacing;
  intervals
    .sort((a, b) => a.bottom - b.bottom)
    .forEach(({ row, bottom }, index) => {
      const limit = 400 - (intervals.length - index - 1) * spacing;
      previous = Math.min(
        limit,
        Math.max(previous + spacing, 36 + (bottom / total) * 364),
      );
      labelY.set(row.id, previous);
    });
  return (
    <div className="rounded-xl border bg-background p-4 shadow-xs">
      <h2 className="flex items-center gap-2 font-semibold">
        <Layers className="size-4 text-emerald-800" />
        Well schematic
      </h2>
      {intervals.length ? (
        <>
          <svg
            viewBox="0 0 360 424"
            aria-label="Section depths, diameters and wall thicknesses"
            className="mx-auto mt-3 max-h-[32rem] w-full rounded-lg border bg-slate-50/60 tabular-nums"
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
              <text x="297" y="19" textAnchor="end">
                Ø (in)
              </text>
              <text x="352" y="19" textAnchor="end">
                Wall (in)
              </text>
            </g>
            <path
              d="M62 36V400M150 36V400"
              stroke="#94a3b8"
              strokeDasharray="4 4"
            />
            {Array.from({ length: 9 }, (_, i) => (
              <g
                key={String(i * total)}
                transform={`translate(0 ${36 + i * 45.5})`}
              >
                <path d="M62 0H348" stroke={i === 0 ? "#94a3b8" : "#e2e8f0"} />
                <path d="M57 0H62" stroke="#94a3b8" />
                <text
                  x="52"
                  y="4"
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                >
                  {Number(((total * i) / 8).toFixed(2))}
                </text>
              </g>
            ))}
            {intervals
              .sort((a, b) => b.diameter - a.diameter)
              .map(({ row, top, bottom, diameter, thickness }) => {
                const scale = 76 / width;
                const radius = diameter * scale;
                const wall = thickness === null ? null : thickness * 2 * scale;
                const wallLabel =
                  thickness === null ? "—" : Number(thickness.toFixed(5));
                const y = 36 + (top / total) * 364;
                const height = ((bottom - top) / total) * 364;
                const end = y + height;
                const tick = labelY.get(row.id) ?? end;
                const selected = row.id === active;
                const open = row.section_type === "open_hole";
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
                        transform={`translate(${150 + side * radius} ${y}) scale(${side} 1)`}
                      >
                        <path
                          d={`M0 0V${height}`}
                          stroke="transparent"
                          strokeWidth="22"
                        />
                        {wall === null ? (
                          <path
                            d={`M0 0V${height}`}
                            stroke="currentColor"
                            strokeDasharray={open ? "5 4" : undefined}
                            strokeWidth={selected ? 3.5 : 2.5}
                          />
                        ) : (
                          <>
                            <rect
                              x={-wall}
                              width={wall}
                              height={height}
                              fill="currentColor"
                              fillOpacity={selected ? 0.22 : 0.07}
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
                              d={`M0 ${height}h9l-9 -${Math.min(10, height)}Z`}
                              fill="currentColor"
                            />
                          </>
                        )}
                      </g>
                    ))}
                    <g transform={`translate(0 ${tick})`} fill="currentColor">
                      <path
                        d={`M${150 + radius + (wall === null ? 0 : 9)} ${end - tick}H238L246 0`}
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
                  </g>
                );
              })}
            {parts.map((part) => {
              const top = Math.max(0, part.top);
              if (part.bottom <= top) return null;
              const y = 36 + (top / total) * 364;
              const h = ((part.bottom - top) / total) * 364;
              const radius = (part.od / width) * 76;
              const inner =
                part.bore === null ? null : (part.bore / width) * 76;
              return (
                <g
                  key={part.id}
                  aria-label={part.name}
                  transform={`translate(150 ${y})`}
                  color={part.color}
                  {...selectionProps(part.id, part.selected, choosePart)}
                >
                  <title>{part.name}</title>
                  <rect
                    x={-radius}
                    width={radius * 2}
                    height={h}
                    fill="transparent"
                  />
                  {[-1, 1].map((side) => (
                    <path
                      key={side}
                      transform={`scale(${side} 1)`}
                      d={
                        inner === null
                          ? `M${radius} 0v${h}`
                          : `M${inner} 0H${radius}v${h}H${inner}Z`
                      }
                      stroke="currentColor"
                      strokeWidth={part.selected ? 2 : 1.3}
                      fill="none"
                    />
                  ))}
                  {part.selected && (
                    <path
                      d={`M${-radius - 10} ${h / 2 - 4}l6 4 -6 4Z`}
                      fill="currentColor"
                    />
                  )}
                </g>
              );
            })}
          </svg>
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
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          Enter top and bottom depths and a diameter to preview the well.
        </p>
      )}
      {children}
    </div>
  );
}
