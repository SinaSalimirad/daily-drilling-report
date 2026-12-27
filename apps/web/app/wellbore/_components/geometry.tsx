import { Layers } from "lucide-react";
import { label } from "../_lib/grid";
import { numeric } from "../_lib/model";
import type { GeometryProps } from "../_types/grid";

function depth(text: string) {
  const n = numeric(text);
  return Number.isFinite(n) ? n : null;
}
export function Geometry({ rows, active, choose }: GeometryProps) {
  const current = rows.find((r) => r.id === active) ?? rows[0];
  const actual = depth(current?.bottom_md ?? "");
  const plan = depth(current?.section_td ?? "");
  const max = Math.max(1, actual ?? 0, plan ?? 0);
  const intervals = rows.flatMap((row) => {
    const top = depth(row.top_md),
      bottom = depth(row.bottom_md),
      diameter =
        (row.section_type !== "open_hole" && depth(row.outer_diameter)) ||
        depth(row.inner_diameter);
    return top !== null && bottom !== null && bottom > top && diameter
      ? [{ row, top, bottom, diameter }]
      : [];
  });
  const total = Math.max(1, ...intervals.map((i) => i.bottom));
  const width = Math.max(1, ...intervals.map((i) => i.diameter));
  return (
    <aside className="grid gap-4 sm:max-[1330px]:grid-cols-2">
      <div className="rounded-xl border bg-background p-4 shadow-xs">
        <h2 className="flex items-center gap-2 font-semibold">
          <Layers className="size-4 text-emerald-800" />
          Well schematic
        </h2>
        {intervals.length ? (
          <svg
            viewBox="0 0 250 260"
            aria-label="Section depths"
            className="mx-auto mt-3 max-h-72 w-full"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <g key={String(i * total)}>
                <path
                  d={`M54 ${16 + i * 56}H245`}
                  stroke="#e4e4e7"
                  strokeDasharray="3 3"
                />
                <text
                  x="48"
                  y={20 + i * 56}
                  textAnchor="end"
                  fontSize="10"
                  fill="#71717a"
                >
                  {Number(((total * i) / 4).toFixed(2))}
                </text>
              </g>
            ))}
            <text x="48" y="257" textAnchor="end" fontSize="10" fill="#71717a">
              ft
            </text>
            {intervals
              .sort((a, b) => b.diameter - a.diameter)
              .map(({ row, top, bottom, diameter }) => {
                const x = (diameter / width) * 80,
                  y = 16 + (top / total) * 224,
                  h = ((bottom - top) / total) * 224;
                const selected = row === current;
                return (
                  // biome-ignore lint/a11y/useSemanticElements: SVG paths need an interactive SVG group.
                  <g
                    key={row.id}
                    role="button"
                    aria-label={label(row.section_type)}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => choose(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        choose(row.id);
                      }
                    }}
                  >
                    <title>
                      {label(row.section_type)} · {bottom} ft
                    </title>
                    <path
                      d={`M${150 - x} ${y}v${h} M${150 + x} ${y}v${h}`}
                      stroke="transparent"
                      strokeWidth="14"
                    />
                    <path
                      d={`M${150 - x} ${y}v${h} M${150 + x} ${y}v${h}`}
                      stroke={selected ? "#167451" : "#94a3b8"}
                      strokeDasharray={
                        row.section_type === "open_hole" ? "5 3" : undefined
                      }
                      strokeWidth={selected ? 5 : 3}
                    />
                  </g>
                );
              })}
          </svg>
        ) : (
          <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
            Enter top and bottom depths and a diameter to preview the well.
          </p>
        )}
      </div>
      {current && (
        <div className="space-y-3 rounded-xl border bg-background p-4 text-sm shadow-xs">
          <h2 className="font-semibold">{label(current.section_type)}</h2>
          <p className="text-xs text-muted-foreground">Bottom depth</p>
          {(
            [
              ["Actual", actual, "bg-emerald-700"],
              ["Planned", plan, "bg-sky-600"],
            ] as const
          ).map(([name, value, color]) => (
            <div key={name} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>{name}</span>
                <b>{value === null ? "—" : `${value} ft`}</b>
              </div>
              <div className="h-1.5 rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${color}`}
                  style={{ width: `${((value ?? 0) / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
          {actual !== null && plan !== null && (
            <p className="border-t pt-3 text-xs">
              {actual === plan
                ? "On plan"
                : `${Number(Math.abs(actual - plan).toFixed(4))} ft ${actual < plan ? "shallower" : "deeper"} than planned`}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
