import { Cylinder, Droplets, Layers, Ruler } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fmt, type Result, toolName } from "@/lib/equipment";
import { cn } from "@/lib/utils";
import type { Tool } from "@/types/equipment.type";

export const card =
  "min-w-0 overflow-hidden rounded-xl border bg-background shadow-xs";
export const layout =
  "grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]";
export const heading = "flex flex-wrap items-center justify-between gap-2 p-4";
type Totals = Result["assembly"]["configured"];
export function Metrics({
  data,
  title,
  length,
}: {
  data?: Totals | null;
  title?: string;
  length?: string;
}) {
  return (
    <section className={card}>
      {title && (
        <h2 className="truncate border-b px-4 py-3 text-sm font-semibold">
          {title}
        </h2>
      )}
      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {(
          [
            [length ?? "Length", "lengthFt", Ruler],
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
type Segment =
  | Result["assembly"]["positions"][number]
  | NonNullable<Result["assembly"]["inserted"]>["parts"][number];
export function Schematic({
  parts,
  tools,
  active,
  choose,
  string = false,
}: {
  parts: Segment[];
  tools: Tool[];
  active: string;
  choose: (id: string) => void;
  string?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const canFocus =
    string &&
    parts.some((p) => !p.assemblyId) &&
    parts.some((p) => p.assemblyId);
  const visible = canFocus && focus ? parts.filter((p) => p.assemblyId) : parts;
  const width = Math.max(1, ...visible.map((p) => p.odIn ?? 0));
  const total = visible.reduce((sum, p) => sum + (p.lengthFt ?? 0), 0);
  return (
    <aside className={card}>
      <header className={heading}>
        <h2 className="flex items-center gap-2 font-semibold">
          <Layers className="size-4 text-emerald-800" />
          {string ? "String" : "Assembly"} schematic
        </h2>
        {canFocus && (
          <Button
            size="xs"
            variant="outline"
            aria-pressed={focus}
            onClick={() => setFocus(!focus)}
          >
            {focus ? "Full string" : "BHA only"}
          </Button>
        )}
      </header>
      {visible.length ? (
        <>
          <div className="flex justify-between border-y bg-zinc-50 px-4 py-2 text-xs text-muted-foreground">
            <span>{visible[0].topFt === null ? "Length" : "MD"} · ft</span>
            <span>OD · in</span>
          </div>
          <div className="max-h-[55vh] overflow-auto py-3">
            {visible.map((p) => {
              const selected = p.id === active || p.assemblyId === active;
              return (
                <button
                  type="button"
                  key={p.id}
                  aria-pressed={selected}
                  onClick={() => choose(p.id)}
                  className={cn(
                    "grid w-full grid-cols-[72px_74px_1fr] items-center gap-2 px-3 text-left text-xs hover:bg-zinc-50",
                    selected && "bg-emerald-50 hover:bg-emerald-50",
                  )}
                  style={{
                    height: Math.max(
                      52,
                      (300 * (p.lengthFt ?? 0)) / (total || 1),
                    ),
                  }}
                >
                  <span className="flex h-full flex-col justify-between py-1 text-right tabular-nums text-muted-foreground">
                    {p.topFt !== null && <span>{fmt(p.topFt)}</span>}
                    <span>{fmt(p.bottomFt ?? p.lengthFt)}</span>
                  </span>
                  <span
                    className={cn(
                      "flex h-full min-w-3 justify-center justify-self-center border-y border-white/60 bg-gradient-to-r from-zinc-500 via-zinc-300 to-zinc-500",
                      selected &&
                        "from-emerald-900 via-emerald-400 to-emerald-800",
                      !p.odIn && "border border-dashed border-zinc-400 bg-none",
                    )}
                    style={{
                      width: p.odIn ? `${(p.odIn / width) * 100}%` : "40%",
                    }}
                  >
                    {p.idIn && p.odIn ? (
                      <span
                        className="bg-white/90"
                        style={{
                          width: `${Math.min(100, (p.idIn / p.odIn) * 100)}%`,
                        }}
                      />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {identify(tools, p.id)}
                    </span>
                    <span className="text-muted-foreground">
                      {fmt(p.odIn)} in
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="border-t px-4 py-3 text-xs text-muted-foreground">
            Short intervals enlarged for readability.
          </p>
        </>
      ) : (
        <p className="border-t p-4 text-sm text-muted-foreground">
          {string
            ? "Enter depths to see the submerged string."
            : "Enter tool lengths to draw the assembly."}
        </p>
      )}
    </aside>
  );
}
