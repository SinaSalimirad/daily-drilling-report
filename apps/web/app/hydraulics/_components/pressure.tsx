import { useState } from "react";
import { card, heading } from "@/components/equipment/geometry";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { display, type Mode, type Report } from "../_lib/preview";

const components = [
  ["drillString", "Drill string", "text-emerald-700"],
  ["bit", "Bit nozzles", "text-sky-500"],
  ["motor", "Motor", "text-amber-400"],
  ["surfaceEquipment", "Surface equipment", "text-violet-400"],
  ["annular", "Annulus", "text-teal-400"],
  ["downholeTools", "Downhole tools", "text-slate-400"],
] as const;

export function Pressure({ report, mode }: { report: Report; mode: Mode }) {
  const [active, highlight] = useState<string | null>(null);
  const balance = report.pressureBalance?.[mode];
  const rows = components.map(([key, label, color]) => ({
    key,
    label,
    color,
    psi: balance?.[`${key}Psi` as const],
    share: balance?.percentages[key],
  }));
  const selected = rows.find((row) => row.key === active);
  const total = balance?.totalPsi;
  return (
    <section className={card}>
      <header className={cn(heading, "border-b")}>
        <h2 className="font-semibold">Pressure distribution</h2>
        <span className="text-xs text-muted-foreground">
          {mode === "virtual" ? "Calculated losses" : "Calibrated to SPP"}
        </span>
      </header>
      <div className="grid items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(160px,35%)_1fr] sm:gap-5 sm:px-5">
        <div
          className="relative mx-auto aspect-square w-full max-w-[194px]"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 100 100"
            className="size-full -rotate-90"
            fill="none"
            strokeWidth="9"
            onPointerLeave={() => highlight(null)}
          >
            <title>Pressure loss by component</title>
            {rows.map(({ key, color, share }, i) => {
              const start = rows
                .slice(0, i)
                .reduce((sum, r) => sum + (r.share ?? 0), 0);
              if (!share) return null;
              const gap = Math.min(0.55, share * 0.25);
              return (
                <circle
                  key={key}
                  cx="50"
                  cy="50"
                  r="44"
                  pathLength={100}
                  stroke="currentColor"
                  strokeDasharray={`${share - gap} ${100 - share + gap}`}
                  strokeDashoffset={-start}
                  className={cn(
                    color,
                    "transition-opacity",
                    active && active !== key && "opacity-30",
                  )}
                  onPointerEnter={() => highlight(key)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-muted-foreground">
              {selected?.label ?? "Total loss"}
            </span>
            <strong className="my-0.5 text-2xl font-semibold tracking-tight tabular-nums">
              {display(selected?.psi ?? total, 1)}
            </strong>
            <span className="text-xs text-muted-foreground">psi</span>
          </div>
        </div>
        <Table className="text-[13px] tabular-nums">
          <caption className="sr-only">
            Total pressure loss {display(total, 1)} psi
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent [&_th]:h-8 [&_th]:px-1 [&_th]:text-xs [&_th]:text-muted-foreground">
              <TableHead>Component</TableHead>
              <TableHead className="text-right">Loss (psi)</TableHead>
              <TableHead className="text-right">Share</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody onMouseLeave={() => highlight(null)}>
            {rows.map(({ key, label, color, psi, share }) => (
              <TableRow
                key={key}
                onMouseEnter={() => highlight(key)}
                className={cn(
                  "border-zinc-100 [&_td]:px-1 [&_td]:py-2",
                  active === key && "bg-zinc-50",
                )}
              >
                <TableCell>
                  <span
                    className={cn(
                      "mr-2 inline-block size-2.5 rounded-[3px] bg-current",
                      color,
                    )}
                  />
                  {label}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {display(psi, 1)}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {share == null ? "—" : `${display(share, 1)}%`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
