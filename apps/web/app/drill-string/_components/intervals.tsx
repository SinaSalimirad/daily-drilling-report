import type { InsertedPart } from "@daily-drilling-report/calc";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  card,
  heading,
  identify,
  Metrics,
} from "@/components/equipment/geometry";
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
import type { Tool } from "@/types/equipment.type";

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
  const selected = rows.find((r) => r.id === active);
  return (
    <>
      <article className={card}>
        <header className={heading}>
          <h2 className="font-semibold">Submerged intervals</h2>
          <span className="text-xs text-muted-foreground">
            Return MD to bit MD
          </span>
        </header>
        <Table className="min-w-[760px] text-[13px] tabular-nums">
          <TableHeader className="border-y bg-zinc-50 [&_th]:text-right [&_th]:text-xs">
            <TableRow>
              <TableHead className="pl-4 text-left!">Tool</TableHead>
              {[
                "Top MD",
                "Bottom MD",
                "Length",
                "OD",
                "ID",
                "Internal",
                "Steel",
                "Closed",
              ].map((name, i) => (
                <TableHead
                  className={i > 4 ? "bg-emerald-50 text-emerald-900" : ""}
                  key={name}
                >
                  {name}
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {i < 3 ? "ft" : i < 5 ? "in" : "bbl"}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow
                key={r.id}
                onClick={() => choose(r.id)}
                data-state={r.id === active ? "selected" : undefined}
                className="cursor-pointer text-right data-[state=selected]:bg-emerald-50"
              >
                <TableCell className="text-left">
                  <div className="flex items-center">
                    {r.children.length > 0 && (
                      <Button
                        aria-label="Toggle components"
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
                    <Button
                      variant="ghost"
                      size="sm"
                      className={r.child ? "ml-8 text-muted-foreground" : ""}
                      onClick={() => choose(r.id)}
                    >
                      {identify(tools, r.id)}
                    </Button>
                  </div>
                </TableCell>
                <TableCell>{fmt(r.topFt)}</TableCell>
                <TableCell>{fmt(r.bottomFt)}</TableCell>
                <TableCell>{fmt(r.lengthFt)}</TableCell>
                <TableCell>{r.od}</TableCell>
                <TableCell>{r.bore}</TableCell>
                <TableCell>{fmt(r.internalBbl)}</TableCell>
                <TableCell>{fmt(r.steelBbl)}</TableCell>
                <TableCell>{fmt(r.closedBbl)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!rows.length && (
          <p className="p-4 text-sm text-muted-foreground">
            Set bit MD deeper than the surface return to display intervals.
          </p>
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
