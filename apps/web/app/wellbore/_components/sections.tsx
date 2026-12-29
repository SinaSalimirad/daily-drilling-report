import { arrayMove } from "@dnd-kit/sortable";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { gridStyles } from "@/components/grid-styles";
import { GridToolbar } from "@/components/grid-toolbar";
import { SortableRow, SortableRows } from "@/components/sortable-rows";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const tableColumns: ColumnDef<Section, string>[] = columns.map(
  ({ id, label, unit }) => ({
    accessorKey: id,
    header: () => (
      <>
        {label}
        {unit && <span className={gridStyles.unit}>{unit}</span>}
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
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
      <article
        inert={busy}
        className={gridStyles.panel}
        onKeyDown={(e) => {
          if (!(e.ctrlKey || e.metaKey)) return;
          const key = e.key.toLowerCase();
          if (key !== "z" && key !== "y") return;
          e.preventDefault();
          if (key === "y" || e.shiftKey) redo();
          else undo();
        }}
      >
        <GridToolbar
          title="Sections"
          item="section"
          count={selected.length}
          dirty={dirty}
          busy={busy}
          invalid={!!errors.size}
          canUndo={canUndo}
          canRedo={canRedo}
          undo={undo}
          redo={redo}
          save={save}
          remove={() => {
            commit(
              table
                .getRowModel()
                .rows.filter((row) => !row.getIsSelected())
                .map((row) => row.original),
            );
            table.resetRowSelection();
          }}
          duplicate={() => add(selected[0].original)}
          discard={() => {
            discard();
            table.resetRowSelection();
          }}
        />
        {firstError && (
          <p role="alert" className="px-4 pb-3 text-xs text-destructive">
            {firstError}
          </p>
        )}
        <SortableRows ids={rows.map((row) => row.id)} move={move}>
          <Table
            aria-label="Wellbore sections"
            className={`${gridStyles.table} min-w-[888px]! [&_input]:h-10`}
          >
            <colgroup>
              <col className="w-12" />
              <col className="w-9" />
              <col className="w-44" />
              <col span={9} />
            </colgroup>
            <TableHeader className={gridStyles.header}>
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
                  className={gridStyles.primaryGroup}
                >
                  Actual geometry
                </TableHead>
                <TableHead
                  colSpan={3}
                  scope="colgroup"
                  className={gridStyles.secondaryGroup}
                >
                  Planned geometry
                </TableHead>
              </TableRow>
              <TableRow>
                {headers.slice(1).map((header) => (
                  <TableHead key={header.id} className={gridStyles.column}>
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:focus-within]:bg-emerald-50">
              {table.getRowModel().rows.map((row) => {
                const { index } = row;
                return (
                  <SortableRow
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
                  </SortableRow>
                );
              })}
            </TableBody>
          </Table>
        </SortableRows>
        {!rows.length && (
          <p className={gridStyles.empty}>
            Add a section to begin defining the well.
          </p>
        )}
        <Button
          variant="ghost"
          onClick={() => add()}
          className={gridStyles.add}
        >
          <Plus />
          Add section
        </Button>
        <footer className={gridStyles.footer}>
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
