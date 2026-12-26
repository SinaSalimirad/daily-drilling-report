"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useWells } from "@/hooks/use-wells";
import type { Well } from "@/types/well.type";
import { DeleteWellDialog } from "./delete-well-dialog";
import { WellDialog } from "./well-dialog";

function timestamp(value: string) {
  return (
    <time className="tabular-nums text-muted-foreground" dateTime={value}>
      {format(new Date(value), "dd MMM yyyy, HH:mm")}
    </time>
  );
}

const columns: ColumnDef<Well>[] = [
  {
    accessorKey: "name",
    header: "Well name",
    cell: ({ row }) => (
      <span className="block min-w-40 max-w-md font-medium whitespace-normal wrap-anywhere">
        {row.original.name}
      </span>
    ),
  },
  {
    accessorKey: "created_at",
    header: "Created",
    cell: ({ row }) => timestamp(row.original.created_at),
  },
  {
    accessorKey: "updated_at",
    header: "Last updated",
    cell: ({ row }) => timestamp(row.original.updated_at),
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <WellDialog well={row.original} />
        <DeleteWellDialog well={row.original} />
      </div>
    ),
  },
];
const empty: Well[] = [];
const subscribe = () => () => {};

export function WellsTable() {
  // Keep the initial markup stable even if the header has already fetched wells.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return hydrated ? (
    <WellsGrid />
  ) : (
    <div className="grid h-60 place-items-center rounded-lg border text-sm text-muted-foreground">
      Loading wells…
    </div>
  );
}

function WellsGrid() {
  "use no memo";
  const { data = empty, isPending, isError, refetch } = useWells();
  const table = useReactTable({
    data,
    columns,
    getRowId: (well) => well.id,
    initialState: { sorting: [{ id: "created_at", desc: true }] },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const name = table.getColumn("name");
  const rows = table.getRowModel().rows;
  const count = table.getFilteredRowModel().rows.length;
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex items-center justify-between gap-3 p-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search wells"
            placeholder="Search wells…"
            className="rounded-md pl-8"
            value={String(name?.getFilterValue() ?? "")}
            onChange={(event) => name?.setFilterValue(event.target.value)}
          />
        </div>
        {!isPending && !isError && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {count} {count === 1 ? "well" : "wells"}
          </span>
        )}
      </div>
      {isError && (
        <div
          role="alert"
          className="flex items-center justify-center gap-3 border-t py-4 text-sm"
        >
          Could not load wells.{" "}
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}
      <Table aria-label="Wells">
        <TableHeader className="border-t bg-muted/60">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                if (!header.column.getCanSort())
                  return (
                    <TableHead
                      key={header.id}
                      className="w-24 px-4 text-center text-xs"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                    </TableHead>
                  );
                const sort = header.column.getIsSorted();
                const Icon =
                  sort === "asc"
                    ? ArrowUp
                    : sort === "desc"
                      ? ArrowDown
                      : ArrowUpDown;
                return (
                  <TableHead
                    key={header.id}
                    className="px-4"
                    aria-sort={
                      sort === "asc"
                        ? "ascending"
                        : sort === "desc"
                          ? "descending"
                          : "none"
                    }
                  >
                    <button
                      type="button"
                      className="flex cursor-pointer items-center gap-2 text-xs font-medium"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      <Icon className="size-3.5 text-muted-foreground" />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className="px-4 py-3">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {!rows.length && !isError && (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-36 text-center text-muted-foreground"
              >
                {isPending
                  ? "Loading wells…"
                  : data.length
                    ? "No matching wells."
                    : "No wells yet. Select New well to get started."}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-end gap-2 border-t px-4 py-2 text-xs">
          Page {table.getState().pagination.pageIndex + 1} of{" "}
          {table.getPageCount()}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}
