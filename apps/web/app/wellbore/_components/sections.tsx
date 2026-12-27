import { arrayMove } from "@dnd-kit/sortable";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Copy, Plus, Redo2, Save, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useEditor } from "../_hooks/use-sections";
import { pasteRows } from "../_lib/grid";
import { columns, toRow } from "../_lib/model";
import type { GridProps, Section } from "../_types/grid";
import { Cells, focusCell } from "./cells";
import { Geometry } from "./geometry";
import { SortableSectionRow, SortableSections } from "./sortable-sections";

const tableColumns: ColumnDef<Section, string>[] = columns.map(
  ({ id, label, unit }) => ({
    accessorKey: id,
    header: () => (
      <>
        {label}
        {unit && (
          <span className="block text-[11px] font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </>
    ),
  }),
);

export function Sections(props: GridProps) {
  "use no memo"; // TanStack Table exposes a stable instance with mutable state.
  const {
    rows,
    errors,
    dirty,
    commit,
    undo,
    redo,
    canUndo,
    canRedo,
    discard,
    busy,
    save,
    endEdit,
  } = useEditor(props);
  const [active, setActive] = useState("");
  const table = useReactTable({
    data: rows,
    columns: tableColumns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });
  const selected = table.getSelectedRowModel().rows;
  const headers = table.getFlatHeaders();
  function add(source?: Section) {
    const row = source ? { ...source, id: crypto.randomUUID() } : toRow();
    commit([...rows, row]);
    table.resetRowSelection();
    setActive(row.id);
    requestAnimationFrame(() => focusCell(rows.length));
  }
  function move(from: number, to: number) {
    if (!rows[from] || !rows[to] || from === to) return;
    commit(arrayMove(rows, from, to));
  }
  const firstError = rows
    .flatMap((row, i) =>
      columns.map((c) => {
        const message = errors.get(row.id + c.id);
        return message && `Row ${i + 1} · ${c.label}: ${message}`;
      }),
    )
    .find(Boolean);
  return (
    <div className="grid min-w-0 items-start gap-5 min-[1330px]:grid-cols-[minmax(0,1fr)_290px]">
      <article
        inert={busy}
        className="min-w-0 overflow-hidden rounded-xl border bg-background shadow-xs [&_[data-slot=table-container]]:max-h-[51vh] [&_[data-slot=table-container]]:scroll-pt-24"
        onKeyDown={(e) => {
          if (!(e.ctrlKey || e.metaKey)) return;
          const key = e.key.toLowerCase();
          if (key !== "z" && key !== "y") return;
          e.preventDefault();
          if (key === "y" || e.shiftKey) redo();
          else undo();
        }}
      >
        <header className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold">Sections</h2>
            {dirty && (
              <span className="text-xs font-medium text-amber-700">
                Unsaved changes
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                [
                  "Delete selected sections",
                  Trash2,
                  !selected.length,
                  () => {
                    commit(
                      table
                        .getRowModel()
                        .rows.filter((row) => !row.getIsSelected())
                        .map((row) => row.original),
                    );
                    table.resetRowSelection();
                  },
                ],
                [
                  "Duplicate selected section",
                  Copy,
                  selected.length !== 1,
                  () => add(selected[0].original),
                ],
                ["Undo", Undo2, !canUndo, undo],
                ["Redo", Redo2, !canRedo, redo],
              ] as const
            ).map(([name, Icon, disabled, click]) => (
              <Button
                key={name}
                variant="ghost"
                size="icon-sm"
                aria-label={name}
                title={name}
                disabled={disabled}
                onClick={click}
              >
                <Icon />
              </Button>
            ))}
            <Separator
              orientation="vertical"
              className="mx-1 data-vertical:h-5"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!dirty && !canRedo}
              onClick={() => {
                discard();
                table.resetRowSelection();
              }}
            >
              Discard
            </Button>
            <Button
              size="sm"
              className="bg-[#1b6348] hover:bg-emerald-900"
              disabled={!dirty || !!errors.size}
              onClick={save}
            >
              <Save />
              {busy ? "Saving…" : "Save"}
            </Button>
          </div>
        </header>
        {firstError && (
          <p role="alert" className="px-4 pb-3 text-xs text-destructive">
            {firstError}
          </p>
        )}
        <SortableSections ids={rows.map((row) => row.id)} move={move}>
          <Table
            aria-label="Wellbore sections"
            className="min-w-[955px] table-fixed border-separate border-spacing-0 text-[13px]"
          >
            <colgroup>
              <col className="w-12" />
              <col className="w-9" />
              <col className="w-48" />
              <col span={9} />
            </colgroup>
            <TableHeader className="sticky top-0 z-10 bg-zinc-50 [&_th]:border-y [&_th]:text-center [&_th]:text-xs [&_th]:font-semibold">
              <TableRow>
                <TableHead rowSpan={2} />
                <TableHead rowSpan={2} className="px-0">
                  <Checkbox
                    aria-label="Select all"
                    disabled={!rows.length}
                    checked={table.getIsAllRowsSelected()}
                    indeterminate={table.getIsSomeRowsSelected()}
                    onCheckedChange={(v) => table.toggleAllRowsSelected(v)}
                  />
                </TableHead>
                <TableHead rowSpan={2} className="text-left!">
                  {flexRender(
                    headers[0].column.columnDef.header,
                    headers[0].getContext(),
                  )}
                </TableHead>
                <TableHead
                  colSpan={6}
                  scope="colgroup"
                  className="h-9 border-l bg-emerald-50 text-emerald-900"
                >
                  Actual geometry
                </TableHead>
                <TableHead
                  colSpan={3}
                  scope="colgroup"
                  className="h-9 border-l bg-sky-50 text-sky-900"
                >
                  Planned geometry
                </TableHead>
              </TableRow>
              <TableRow>
                {headers.slice(1).map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-12 border-t-0! border-l px-0"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => {
                const { index } = row;
                return (
                  <SortableSectionRow
                    key={row.id}
                    id={row.id}
                    index={index}
                    selected={row.getIsSelected()}
                    activate={setActive}
                    move={move}
                  >
                    <TableCell className="px-0 text-center">
                      <Checkbox
                        aria-label={`Select row ${index + 1}`}
                        checked={row.getIsSelected()}
                        onCheckedChange={(v) => row.toggleSelected(v)}
                      />
                    </TableCell>
                    <Cells
                      row={row}
                      errors={errors}
                      endEdit={endEdit}
                      change={(key, value, group) =>
                        commit(
                          rows.map((r) =>
                            r === row.original ? { ...r, [key]: value } : r,
                          ),
                          group ? row.id + key : "",
                        )
                      }
                      paste={(col, text) => {
                        try {
                          commit(pasteRows(rows, columns, index, col, text));
                        } catch (e) {
                          toast.add({
                            type: "error",
                            title:
                              e instanceof Error ? e.message : "Paste failed",
                          });
                        }
                      }}
                    />
                  </SortableSectionRow>
                );
              })}
            </TableBody>
          </Table>
        </SortableSections>
        {!rows.length && (
          <p className="px-5 pt-5 text-sm text-muted-foreground">
            Add a section to begin defining the well.
          </p>
        )}
        <Button
          variant="ghost"
          onClick={() => add()}
          className="h-12 w-full justify-start rounded-none px-4 text-emerald-900 hover:bg-emerald-50"
        >
          <Plus />
          Add section
        </Button>
        <footer className="flex flex-wrap justify-between gap-2 border-t bg-zinc-50 px-4 py-3 text-xs text-muted-foreground">
          <span>
            {rows.length} {rows.length === 1 ? "section" : "sections"} ·{" "}
            {selected.length} selected
          </span>
        </footer>
      </article>
      <Geometry
        rows={rows}
        active={active}
        choose={(id) => {
          setActive(id);
          focusCell(rows.findIndex((r) => r.id === id));
        }}
      />
    </div>
  );
}
