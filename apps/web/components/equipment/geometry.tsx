import { Cylinder, Droplets, Layers, Ruler } from "lucide-react";
import { fmt, type Result, toolName } from "@/lib/equipment";
import type { Tool } from "@/types/equipment.type";

export const card =
  "min-w-0 overflow-hidden rounded-xl border bg-background shadow-xs";
export const layout =
  "grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]";
export const heading = "flex flex-wrap items-center justify-between gap-2 p-4";
type Totals = Result["assembly"]["configured"];
export function Metrics({
  data,
  pipeLength,
}: {
  data: Totals | null;
  pipeLength: number;
}) {
  return (
    <section className={card}>
      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {(
          [
            ["Total string length", "lengthFt", Ruler],
            ["Internal volume", "internalBbl", Droplets],
            ["Steel displacement", "steelBbl", Layers],
            ["Closed displacement", "closedBbl", Cylinder],
          ] as const
        ).map(([name, key, Icon]) => (
          <div key={key} className="bg-background p-4">
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
              <Icon className="size-4 shrink-0 text-emerald-800" />
              {name}
            </dt>
            <dd className="mt-2 text-lg font-semibold tabular-nums">
              {fmt(data?.[key])}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {key === "lengthFt" ? "ft" : "bbl"}
              </span>
            </dd>
            {key === "lengthFt" && (
              <p className="mt-1 text-xs text-muted-foreground">
                DP {fmt(data ? pipeLength : null)} ft · BHA{" "}
                {fmt(
                  data?.lengthFt != null ? data.lengthFt - pipeLength : null,
                )}{" "}
                ft
              </p>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
export function identify(tools: Tool[], id: string) {
  for (const t of tools) {
    if (t.id === id) return t.tool ? toolName(t.tool) : "Select tool";
    const part = t.parts.find((p) => p.id === id);
    if (part) return part.name || "Component";
  }
  return "Drill pipe";
}
