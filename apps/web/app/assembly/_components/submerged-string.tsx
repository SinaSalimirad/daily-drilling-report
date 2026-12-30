import { Waves } from "lucide-react";
import { card } from "@/components/equipment/geometry";
import { toolColors } from "@/components/equipment/tool-body";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt, type Result, toolName } from "@/lib/equipment";
import type { Tool } from "@/types/equipment.type";

const columns = [
  ["topFt", "Top MD", "ft"],
  ["bottomFt", "Bottom MD", "ft"],
  ["lengthFt", "Length", "ft"],
  ["steelBbl", "Steel disp.", "bbl"],
  ["internalBbl", "Internal vol.", "bbl"],
  ["closedBbl", "Closed disp.", "bbl"],
] as const;

export function SubmergedString({
  assembly,
  tools,
  active,
  choose,
}: {
  assembly: Result["assembly"];
  tools: Tool[];
  active: string;
  choose: (toolId: string, id: string) => void;
}) {
  const { inserted } = assembly;
  const parts = inserted?.parts ?? [];
  const labels = new Map<
    string,
    { name: string; number: string; color: string }
  >();
  tools.forEach((tool, i) => {
    if (!tool.tool) return;
    const name = toolName(tool.tool);
    const color = toolColors[tool.tool];
    labels.set(tool.id, { name, color, number: String(i + 1) });
    tool.parts.forEach((part, j) => {
      labels.set(part.id, {
        name: part.name ? `${name} · ${part.name}` : name,
        color,
        number: `${i + 1}.${j + 1}`,
      });
    });
  });
  return (
    <section className={`${card} @container`}>
      <header className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Waves className="size-4 text-sky-700" />
          Submerged string
        </h2>
        {!!parts.length && (
          <span className="text-xs tabular-nums text-muted-foreground">
            Return{" "}
            <b className="font-medium text-foreground">
              {fmt(parts[0].topFt)} ft
            </b>{" "}
            → Bit{" "}
            <b className="font-medium text-foreground">
              {fmt(parts.at(-1)?.bottomFt)} ft
            </b>
          </span>
        )}
      </header>
      {inserted && parts.length ? (
        <Table
          aria-label="Submerged string"
          className="text-[13px] tabular-nums @max-[680px]:block @max-[680px]:[&_tr]:grid @max-[680px]:[&_tr]:grid-cols-3 @max-[680px]:[&_td:first-child]:col-span-3 @max-[680px]:[&_td]:text-left"
        >
          <TableHeader className="border-y bg-zinc-50 @max-[680px]:hidden">
            <TableRow>
              <TableHead className="pl-4 text-xs">Tool / component</TableHead>
              {columns.map(([key, label, unit]) => (
                <TableHead
                  key={key}
                  className="h-12 text-right text-xs last:pr-4"
                >
                  {label}
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {unit}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="@max-[680px]:block">
            {parts.map((p) => {
              const label = labels.get(p.id);
              const selected = p.id === active || p.assemblyId === active;
              return (
                <TableRow
                  key={p.id}
                  data-state={selected ? "selected" : undefined}
                  className="text-right hover:bg-sky-50/60 data-[state=selected]:bg-sky-50"
                >
                  <TableCell className="pl-4 text-left whitespace-normal">
                    <button
                      type="button"
                      className="flex cursor-pointer items-center gap-2 rounded-sm py-1 text-left font-medium wrap-anywhere hover:underline"
                      aria-pressed={selected}
                      onClick={() => choose(p.assemblyId ?? p.id, p.id)}
                    >
                      <span className="min-w-5 text-xs text-muted-foreground">
                        {label?.number}
                      </span>
                      <span
                        className="h-4 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: label?.color }}
                      />
                      {label?.name ?? "Drill pipe"}
                    </button>
                  </TableCell>
                  {columns.map(([key, title, unit]) => (
                    <TableCell
                      key={key}
                      className="last:pr-4 @max-[680px]:px-3"
                    >
                      <span className="hidden text-[11px] text-muted-foreground @max-[680px]:block">
                        {title} ({unit})
                      </span>
                      {fmt(p[key])}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter className="bg-sky-50/70 text-sky-950 @max-[680px]:block">
            <TableRow className="text-right">
              <TableCell
                colSpan={3}
                className="py-3 pl-4 text-left @max-[680px]:col-span-2!"
              >
                Submerged total
              </TableCell>
              {columns.map(([key, label, unit]) =>
                key === "topFt" || key === "bottomFt" ? null : (
                  <TableCell key={key} className="last:pr-4 @max-[680px]:px-3">
                    <span className="hidden text-[11px] font-normal @max-[680px]:block">
                      {label} ({unit})
                    </span>
                    {fmt(inserted[key])}
                  </TableCell>
                ),
              )}
            </TableRow>
          </TableFooter>
        </Table>
      ) : (
        <p className="border-t bg-zinc-50 px-4 py-4 text-sm text-muted-foreground">
          {assembly.lengthDifferenceFt && tools.length
            ? "Match Bit MD to the total string length to see submerged intervals."
            : inserted
              ? "No tools lie between the return depth and the bit."
              : "Enter tool lengths, Bit MD and the surface return depth to see submerged intervals."}
        </p>
      )}
    </section>
  );
}
