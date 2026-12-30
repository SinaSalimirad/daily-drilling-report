import type { InsertedPart } from "@daily-drilling-report/calc";
import { ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  card,
  heading,
  identify,
  Metrics,
} from "@/components/equipment/geometry";
import { toolColors } from "@/components/equipment/tool-body";
import { gridStyles } from "@/components/grid-styles";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt } from "@/lib/equipment";
import { cn } from "@/lib/utils";
import type { Tool } from "@/types/equipment.type";

const columns = [
  ["Top MD", "ft"],
  ["Bottom MD", "ft"],
  ["Length", "ft"],
  ["OD", "in"],
  ["ID", "in"],
  ["Internal vol.", "bbl"],
  ["Steel disp.", "bbl"],
  ["Closed disp.", "bbl"],
] as const;

function group(parts: InsertedPart[]) {
  const groups = new Map<string, InsertedPart[]>();
  for (const p of parts) {
    const id = p.assemblyId ?? p.id;
    const group = groups.get(id);
    if (group) group.push(p);
    else groups.set(id, [p]);
  }
  return Array.from(groups, ([id, items]) => {
    const first = items[0];
    const bottomFt = items[items.length - 1].bottomFt;
    const sum = (key: "internalBbl" | "steelBbl" | "closedBbl") =>
      items.some((p) => p[key] === null)
        ? null
        : items.reduce((s, p) => s + (p[key] ?? 0), 0);
    const common = (key: "odIn" | "idIn") =>
      items.every((p) => p[key] === first[key]) ? fmt(first[key]) : "Varies";
    return {
      id,
      assemblyId: first.assemblyId,
      topFt: first.topFt,
      bottomFt,
      lengthFt: bottomFt - first.topFt,
      od: common("odIn"),
      bore: common("idIn"),
      internalBbl: sum("internalBbl"),
      steelBbl: sum("steelBbl"),
      closedBbl: sum("closedBbl"),
      children: id === first.id ? [] : items,
    };
  });
}
export function Intervals({
  parts,
  tools,
  active,
  choose,
}: {
  parts: InsertedPart[];
  tools: Tool[];
  active: string;
  choose: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const groups = group(parts);
  const rows = groups.flatMap((g) => {
    const open =
      expanded.includes(g.id) || g.children.some((p) => p.id === active);
    return [
      { ...g, open, child: false },
      ...(open
        ? g.children.map((p) => ({
            ...p,
            od: fmt(p.odIn),
            bore: fmt(p.idIn),
            children: [],
            open: false,
            child: true,
          }))
        : []),
    ];
  });
  const kinds = new Map(tools.map((t) => [t.id, t.tool]));
  const selected = rows.find((r) => r.id === active);
  return (
    <>
      <article className={cn(card, "@container")}>
        <header className={heading}>
          <h2 className="font-semibold">Submerged intervals</h2>
          <Link
            className="flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline"
            href="/assembly"
          >
            Assembly <ArrowUpRight className="size-3.5" />
          </Link>
        </header>
        <Table className="table-fixed border-separate border-spacing-0 text-[13px] tabular-nums @max-[800px]:text-xs @max-[680px]:block">
          <TableHeader
            className={cn(
              gridStyles.header,
              "[&_th]:whitespace-normal @max-[680px]:hidden",
            )}
          >
            <TableRow>
              <TableHead rowSpan={2} className="w-[22%] pl-4 text-left!">
                Tool
              </TableHead>
              <TableHead
                colSpan={5}
                scope="colgroup"
                className={gridStyles.primaryGroup}
              >
                String geometry
              </TableHead>
              <TableHead
                colSpan={3}
                scope="colgroup"
                className={gridStyles.secondaryGroup}
              >
                Calculated
              </TableHead>
            </TableRow>
            <TableRow>
              {columns.map(([name, unit]) => (
                <TableHead key={name} className={gridStyles.column}>
                  {name}
                  <span className={gridStyles.unit}>{unit}</span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="@max-[680px]:block @max-[680px]:border-t">
            {rows.map((r) => {
              const kind = r.assemblyId
                ? kinds.get(r.assemblyId)
                : "drill_pipe";
              const name = identify(tools, r.id);
              const values = [
                fmt(r.topFt),
                fmt(r.bottomFt),
                fmt(r.lengthFt),
                r.od,
                r.bore,
                fmt(r.internalBbl),
                fmt(r.steelBbl),
                fmt(r.closedBbl),
              ];
              return (
                <TableRow
                  key={r.id}
                  onClick={() => choose(r.id)}
                  data-state={r.id === active ? "selected" : undefined}
                  className="cursor-pointer hover:bg-emerald-50/60 data-[state=selected]:bg-emerald-50 [&:not(:last-child)>td]:border-b @max-[680px]:grid @max-[680px]:grid-cols-[1.4fr_1fr_1fr] @max-[680px]:border-b"
                >
                  <TableCell
                    className={cn(
                      "h-11 whitespace-normal @max-[680px]:flex @max-[680px]:h-auto @max-[680px]:items-center",
                      r.child && "pl-6 text-muted-foreground",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      {r.children.length > 0 && (
                        <Button
                          aria-label={`Toggle ${name} components`}
                          aria-expanded={r.open}
                          variant="ghost"
                          size="icon-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            choose(r.id);
                            setExpanded(
                              r.open
                                ? expanded.filter((id) => id !== r.id)
                                : [...expanded, r.id],
                            );
                          }}
                        >
                          {r.open ? <ChevronDown /> : <ChevronRight />}
                        </Button>
                      )}
                      <button
                        type="button"
                        aria-pressed={r.id === active}
                        className="flex min-w-0 cursor-pointer items-center gap-2 rounded-sm pl-1.5 text-left font-medium wrap-anywhere aria-pressed:text-emerald-900"
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: kind
                              ? toolColors[kind]
                              : undefined,
                          }}
                        />
                        {name}
                      </button>
                    </div>
                  </TableCell>
                  {columns.map(([label, unit], i) => (
                    <TableCell
                      key={label}
                      className={cn(
                        gridStyles.cell,
                        "px-1 py-2 whitespace-normal wrap-anywhere",
                        unit === "bbl" && gridStyles.secondaryCell,
                        unit === "in"
                          ? "@max-[680px]:order-1"
                          : "@max-[680px]:order-2",
                      )}
                    >
                      <span className="hidden text-[11px] text-muted-foreground @max-[680px]:block">
                        {label} ({unit})
                      </span>
                      {values[i]}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {!rows.length ? (
          <p className="p-4 text-sm text-muted-foreground">
            Set bit MD deeper than the surface return to display intervals.
          </p>
        ) : (
          <footer className={gridStyles.footer}>
            <span>
              {groups.length} {groups.length === 1 ? "interval" : "intervals"}
            </span>
            <span>
              Return MD <b>{fmt(parts[0].topFt)} ft</b> · Bit MD{" "}
              <b>{fmt(parts.at(-1)?.bottomFt)} ft</b>
            </span>
          </footer>
        )}
      </article>
      {selected && (
        <Metrics
          title={`${identify(tools, active)} · ${fmt(selected.topFt)} – ${fmt(selected.bottomFt)} ft MD`}
          data={selected}
        />
      )}
    </>
  );
}
