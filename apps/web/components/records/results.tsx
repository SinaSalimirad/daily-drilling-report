import Link from "next/link";
import type { ReactNode } from "react";
import { card, heading } from "@/components/equipment/geometry";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt } from "@/lib/equipment";

type Props = {
  title: string;
  link: [string, string];
  columns: [string, string?][];
  rows: { id: string; cells: ReactNode[] }[];
  empty: string;
};
export function Results({ title, columns, rows, empty, link }: Props) {
  return (
    <section className={card}>
      <header className={heading}>
        <h2 className="font-semibold">{title}</h2>
        <Link
          className="text-sm font-medium text-emerald-800 hover:underline"
          href={link[0]}
        >
          {link[1]} →
        </Link>
      </header>
      <Table className="text-[13px] tabular-nums">
        <TableHeader className="border-y bg-zinc-50 [&_th]:h-12 [&_th]:px-4 [&_th]:text-right [&_th]:text-xs [&_th:first-child]:text-left">
          <TableRow>
            {columns.map(([name, unit]) => (
              <TableHead
                className={unit ? "bg-emerald-50 text-emerald-900" : ""}
                key={name}
              >
                {name}
                <span className="block text-[11px] font-normal text-muted-foreground">
                  {unit}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              className="text-right [&_td]:h-11 [&_td]:px-4 [&_td:first-child]:text-left"
            >
              {row.cells.map((cell, i) => (
                <TableCell key={columns[i][0]}>
                  {typeof cell === "number" ? fmt(cell) : (cell ?? "—")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!rows.length && (
        <p className="p-5 text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}
