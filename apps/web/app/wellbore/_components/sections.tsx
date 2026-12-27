import {
  Copy,
  GripVertical,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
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

export function Sections(props: GridProps) {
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
  const [checked, setChecked] = useState<string[]>([]);
  const [active, setActive] = useState("");
  const selected = rows.filter((row) => checked.includes(row.id));
  const all = !!rows.length && selected.length === rows.length;
  function add(source?: Section) {
    const row = source ? { ...source, id: crypto.randomUUID() } : toRow();
    commit([...rows, row]);
    setChecked([]);
    setActive(row.id);
    requestAnimationFrame(() => focusCell(rows.length));
  }
  function move(from: number, to: number) {
    if (!rows[from] || !rows[to] || from === to) return;
    const next = rows.slice();
    next.splice(from, 1);
    next.splice(to, 0, rows[from]);
    commit(next);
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
                    commit(rows.filter((r) => !checked.includes(r.id)));
                    setChecked([]);
                  },
                ],
                [
                  "Duplicate selected section",
                  Copy,
                  selected.length !== 1,
                  () => add(selected[0]),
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
                setChecked([]);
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
              <TableHead rowSpan={2}>#</TableHead>
              <TableHead rowSpan={2} className="px-0">
                <Checkbox
                  aria-label="Select all"
                  disabled={!rows.length}
                  checked={all}
                  indeterminate={!!selected.length && !all}
                  onCheckedChange={(v) =>
                    setChecked(v ? rows.map((r) => r.id) : [])
                  }
                />
              </TableHead>
              <TableHead rowSpan={2} className="text-left!">
                Section type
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
              {columns.slice(1).map((c) => (
                <TableHead
                  key={c.id}
                  className="h-12 border-t-0! border-l px-0"
                >
                  {c.label}
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {c.unit}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow
                key={row.id}
                data-state={checked.includes(row.id) ? "selected" : undefined}
                onFocus={() => setActive(row.id)}
                onPointerDown={() => setActive(row.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  move(
                    rows.findIndex(
                      (r) =>
                        r.id ===
                        e.dataTransfer.getData("application/x-section"),
                    ),
                    index,
                  );
                }}
                className="data-[state=selected]:bg-emerald-50 [&>td]:border-b"
              >
                <TableCell className="p-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    draggable
                    aria-label={`Move section ${index + 1}`}
                    title="Drag or use ↑ and ↓"
                    className="w-full cursor-grab gap-0 text-xs text-muted-foreground"
                    onDragStart={(e) =>
                      e.dataTransfer.setData("application/x-section", row.id)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                        e.preventDefault();
                        move(index, index + (e.key === "ArrowUp" ? -1 : 1));
                      }
                    }}
                  >
                    <GripVertical />
                    {index + 1}
                  </Button>
                </TableCell>
                <TableCell className="px-0 text-center">
                  <Checkbox
                    aria-label={`Select row ${index + 1}`}
                    checked={checked.includes(row.id)}
                    onCheckedChange={(v) =>
                      setChecked(
                        v
                          ? [...checked, row.id]
                          : checked.filter((id) => id !== row.id),
                      )
                    }
                  />
                </TableCell>
                <Cells
                  row={row}
                  index={index}
                  errors={errors}
                  endEdit={endEdit}
                  change={(key, value, group) =>
                    commit(
                      rows.map((r) => (r === row ? { ...r, [key]: value } : r)),
                      group ? row.id + key : "",
                    )
                  }
                  paste={(col, text) => {
                    try {
                      commit(pasteRows(rows, columns, index, col, text));
                    } catch (e) {
                      toast.add({
                        type: "error",
                        title: e instanceof Error ? e.message : "Paste failed",
                      });
                    }
                  }}
                />
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
