import { ChartBar } from "lucide-react";
import { measurement, sectionColors } from "../_lib/geometry";
import { label } from "../_lib/grid";
import type { GeometryProps } from "../_types/grid";

export function DepthComparison({ rows, active, choose }: GeometryProps) {
  if (!rows.length) return null;
  const sections = rows.map((row) => ({
    row,
    actual: measurement(row.bottom_md),
    planned: measurement(row.section_td),
  }));
  const max =
    Math.max(
      ...sections.map(({ actual, planned }) =>
        Math.max(actual ?? 0, planned ?? 0),
      ),
    ) || 1;

  return (
    <section className="overflow-hidden rounded-xl border bg-background shadow-xs">
      <h2 className="flex items-center gap-2 border-b px-4 py-3 font-semibold">
        <ChartBar className="size-4 text-emerald-800" />
        Bottom depth
      </h2>
      <ol className="divide-y text-sm tabular-nums">
        {sections.map(({ row, actual, planned }, index) => {
          const color = sectionColors[row.section_type];
          return (
            <li
              key={row.id}
              aria-current={row.id === active ? "true" : undefined}
              className="relative space-y-2 px-4 py-3 hover:bg-zinc-50 aria-current:bg-zinc-50"
              style={{
                boxShadow:
                  row.id === active ? `inset 3px 0 ${color}` : undefined,
              }}
            >
              <h3 className="font-semibold" style={{ color }}>
                <button
                  type="button"
                  aria-pressed={row.id === active}
                  className="cursor-pointer text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-current focus-visible:after:ring-inset"
                  onClick={() => choose(row.id)}
                >
                  {index + 1}. {label(row.section_type)}
                </button>
              </h3>
              {(
                [
                  ["Actual", actual],
                  ["Planned", planned],
                ] as const
              ).map(([name, value]) => (
                <div key={name} className="flex items-center gap-2 text-xs">
                  <span className="w-12">{name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${((value ?? 0) / max) * 100}%`,
                        backgroundColor: color,
                        backgroundImage:
                          name === "Planned"
                            ? "repeating-linear-gradient(135deg, #ffffffa6 0 3px, transparent 3px 6px)"
                            : undefined,
                      }}
                    />
                  </div>
                  <b className="min-w-16 text-right">
                    {value === null ? "—" : `${value} ft`}
                  </b>
                </div>
              ))}
              {actual !== null && planned !== null && (
                <p className="text-xs text-muted-foreground">
                  {actual === planned
                    ? "On plan"
                    : `${Number(Math.abs(actual - planned).toFixed(4))} ft ${actual < planned ? "shallower" : "deeper"} than planned`}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
