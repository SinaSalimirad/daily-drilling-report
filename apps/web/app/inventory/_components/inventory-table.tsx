"use client";

import { cn } from "cn";
import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type StockRow as InventoryRow,
  priceText as money,
  packageText,
} from "@/lib/products";

// The sheet has two header levels (a group name over its sub-columns), so the header is written
// by hand with rowSpan/colSpan. This is a fixed report, not a generic data table.
const HEAD = "px-3 text-center";
// First column of each group gets a heavier left edge, like the vertical rules in the sheet.
const GROUP_START = "border-l border-zinc-300";
// Highlight daily movements like the paper sheet.
const INPUT_TINT = "bg-amber-50";

function InventoryRowCells({
  row,
  index,
}: {
  row: InventoryRow;
  index: number;
}) {
  const numeric = "text-center tabular-nums";
  return (
    <>
      <TableCell className="text-center text-muted-foreground">
        {index + 1}
      </TableCell>
      <TableCell className="font-medium">
        {row.product.name}
        {row.product.specific_gravity !== null && (
          <span className="block text-xs font-normal text-muted-foreground">
            SG {row.product.specific_gravity}
          </span>
        )}
      </TableCell>
      <TableCell className="text-center">{packageText(row.product)}</TableCell>
      <TableCell className={numeric}>{money(row.unit_price)}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>{row.initial}</TableCell>

      <TableCell className={cn(numeric, GROUP_START, INPUT_TINT)}>
        {row.received}
      </TableCell>
      <TableCell className={cn(numeric, INPUT_TINT)}>{row.used}</TableCell>
      <TableCell className={cn(numeric, INPUT_TINT)}>{row.returned}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.section_used}
      </TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.monthly_received}
      </TableCell>
      <TableCell className={numeric}>{row.monthly_used}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.cumulative_received}
      </TableCell>
      <TableCell className={numeric}>{row.cumulative_used}</TableCell>
      <TableCell className={numeric}>{row.cumulative_returned}</TableCell>

      <TableCell
        className={cn(
          numeric,
          GROUP_START,
          "font-medium",
          row.final_stock < 0
            ? "text-destructive"
            : "bg-emerald-50 text-emerald-950",
        )}
      >
        {row.final_stock}
      </TableCell>
      <TableCell className={cn(numeric, GROUP_START)}>
        {money(row.daily_cost)}
      </TableCell>
    </>
  );
}

export function InventoryTable({
  rows,
  emptyMessage,
  renderActions,
}: {
  rows: InventoryRow[];
  emptyMessage: string;
  renderActions: (row: InventoryRow) => ReactNode;
}) {
  return (
    <div className="overflow-hidden">
      <Table className="text-[13px]">
        <TableHeader className="border-y bg-zinc-50 text-xs [&_th]:h-8">
          <TableRow>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              No.
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, "text-left")}
            >
              Product name
            </TableHead>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              Package
            </TableHead>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              Unit price (€)
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Initial stock
            </TableHead>
            <TableHead
              colSpan={3}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Daily
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Section used
            </TableHead>
            <TableHead
              colSpan={2}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Monthly
            </TableHead>
            <TableHead
              colSpan={3}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Cumulative
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Final stock
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Daily cost (€)
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
          <TableRow>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Return
            </TableHead>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Return
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={17}
                className="h-24 px-2 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow key={row.id}>
                <InventoryRowCells row={row} index={index} />
                <TableCell className={cn("text-center", GROUP_START)}>
                  {renderActions(row)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
