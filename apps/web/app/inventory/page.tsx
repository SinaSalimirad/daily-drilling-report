"use client";
import type { InventoryQuery } from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Package, Pencil, Plus, Trash2, Warehouse } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { card, heading } from "@/components/equipment/geometry";
import { Loading, Workspace } from "@/components/records/workspace";
import { useReportDate } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { inventoryQuery } from "@/lib/products";
import { InventoryTable } from "./_components/inventory-table";
import { RowDialog, type RowEdit } from "./_components/row-dialog";

function InventorySheet({ query }: { query: InventoryQuery }) {
  const sheet = useQuery(inventoryQuery(query));
  const [edit, setEdit] = useState<RowEdit | null>(null);
  if (!sheet.data) return <Loading query={sheet} />;
  return (
    <article className={card}>
      <header className={heading}>
        <h2 className="flex items-center gap-2 font-semibold">
          <Warehouse className="size-4 text-emerald-800" />
          {query.snapshot_id ? "Report inventory" : "Current stock"}{" "}
          <span className="text-xs font-normal text-muted-foreground">
            {sheet.data.length} products
          </span>
        </h2>
        <Button
          className="bg-[#1b6348] hover:bg-emerald-900"
          onClick={() => setEdit({})}
        >
          <Plus /> New row
        </Button>
      </header>
      <InventoryTable
        rows={sheet.data}
        emptyMessage="No products in this inventory yet. Use New row to add one."
        renderActions={(row) => (
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${row.product.name}`}
              onClick={() => setEdit({ row })}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive"
              aria-label={`Remove ${row.product.name}`}
              onClick={() => setEdit({ row, remove: true })}
            >
              <Trash2 />
            </Button>
          </div>
        )}
      />
      {edit && (
        <RowDialog
          {...edit}
          query={query}
          rows={sheet.data}
          close={() => setEdit(null)}
        />
      )}
    </article>
  );
}
export default function InventoryPage() {
  const [date] = useReportDate();
  const day = date && format(date, "yyyy-MM-dd");
  return (
    <Workspace
      title="Inventory"
      description="Track daily movements and balances for the selected well. Totals include earlier reports through the selected date."
      action={
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/products" />}
        >
          <Package />
          Product list
        </Button>
      }
    >
      {(scope) =>
        day && (
          <InventorySheet
            key={day}
            query={scope.snapshot_id ? scope : { ...scope, date: day }}
          />
        )
      }
    </Workspace>
  );
}
