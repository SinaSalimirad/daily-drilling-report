import { arrayMove } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { gridStyles as styles } from "@/components/grid-styles";
import { GridToolbar } from "@/components/grid-toolbar";
import { SortableRow, SortableRows } from "@/components/sortable-rows";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type Actions = Omit<
  ComponentProps<typeof GridToolbar>,
  "title" | "item" | "count" | "remove" | "duplicate"
>;
type Row = { key: string };
export type Column<R> = {
  title: string;
  unit?: string;
  width?: number;
  required?: boolean;
  field?: string;
  render?: (row: R, index: number, name: string) => ReactNode;
  input?: keyof R;
  text?: boolean;
  disabled?: (row: R) => boolean;
};
type Group<R> = { name: string; columns: Column<R>[] };
type Props<R> = {
  title: string;
  item: string;
  rows: R[];
  groups: Group<R>[];
  create: (source?: R) => R;
  change: (rows: R[], field?: string) => void;
  editor: {
    actions: Actions;
    errors: Map<string, string>;
    endEdit: () => void;
    stale: boolean;
  };
  path?: string;
  hideAdd?: boolean;
  addInToolbar?: boolean;
  neutralGroupHeaders?: boolean;
  empty?: ReactNode;
  footer?: ReactNode;
};
export function RecordGrid<R extends Row>({
  title,
  item,
  rows,
  groups,
  create,
  change,
  editor,
  path = "rows",
  hideAdd,
  addInToolbar,
  neutralGroupHeaders,
  empty,
  footer,
}: Props<R>) {
  const [checked, select] = useState<string[]>([]);
  const gridId = useId();
  const selected = rows.filter((r) => checked.includes(r.key));
  const columns = groups.flatMap((g) => g.columns);
  const firstInput = columns.findIndex((c) => c.input !== undefined);
  const contentWidth = columns.reduce((sum, c) => sum + (c.width ?? 116), 0);
  const secondaryGroup = neutralGroupHeaders
    ? "h-9 border-l bg-zinc-100 text-zinc-800"
    : styles.secondaryGroup;
  const { actions, errors, stale } = editor;
  function move(from: number, to: number) {
    if (rows[from] && rows[to] && from !== to)
      change(arrayMove(rows, from, to));
  }
  function add(source?: R) {
    const row = create(source);
    change([...rows, row]);
    select([]);
    requestAnimationFrame(() =>
      document.getElementById(gridId + row.key)?.focus(),
    );
  }
  const issue = (i: number, c: Column<R>) =>
    errors.get(`${path}.${i}.${c.field ?? String(c.input)}`);
  const firstError = rows
    .flatMap((_, i) =>
      columns.map(
        (c) => issue(i, c) && `Row ${i + 1} · ${c.title} · ${issue(i, c)}`,
      ),
    )
    .find(Boolean);
  const message = stale
    ? "This data has changed. Discard your draft to load the latest version."
    : (firstError ??
      errors.get(path) ??
      (errors.size ? "Check the highlighted fields before saving." : null));
  const addButton = !hideAdd && (
    <Button
      variant={addInToolbar ? "outline" : "ghost"}
      size={addInToolbar ? "sm" : "default"}
      className={addInToolbar ? undefined : styles.add}
      onClick={() => add()}
    >
      <Plus />
      Add {item}
    </Button>
  );
  return (
    <article
      className={styles.panel}
      inert={actions.busy}
      onKeyDown={(event) => {
        if (!(event.ctrlKey || event.metaKey)) return;
        const key = event.key.toLowerCase();
        if (key !== "z" && key !== "y") return;
        event.preventDefault();
        if (key === "y" || event.shiftKey) actions.redo();
        else actions.undo();
      }}
    >
      <GridToolbar
        {...actions}
        title={title}
        item={item}
        count={selected.length}
        beforeUndo={addInToolbar && addButton}
        remove={() => {
          change(rows.filter((r) => !checked.includes(r.key)));
          select([]);
        }}
        duplicate={() => add(selected[0])}
        discard={() => {
          actions.discard();
          select([]);
        }}
      />
      {message && (
        <p role="alert" className="px-4 pb-3 text-xs text-destructive">
          {message}
        </p>
      )}
      <SortableRows ids={rows.map((r) => r.key)} move={move}>
        <Table
          aria-label={title}
          className="table-fixed border-separate border-spacing-0 text-[13px]"
          style={{ minWidth: 84 + contentWidth }}
        >
          <colgroup>
            <col className="w-12" />
            <col className="w-9" />
            {columns.map((c) => (
              <col
                key={c.title}
                style={{
                  width: `calc((100% - 5.25rem) * ${(c.width ?? 116) / contentWidth})`,
                }}
              />
            ))}
          </colgroup>
          <TableHeader className={styles.header}>
            <TableRow>
              <TableHead rowSpan={2} />
              <TableHead rowSpan={2} className="px-0">
                <Checkbox
                  className="mx-auto after:-inset-x-2"
                  aria-label={`Select all ${item}s`}
                  disabled={!rows.length}
                  checked={!!rows.length && selected.length === rows.length}
                  indeterminate={
                    !!selected.length && selected.length < rows.length
                  }
                  onCheckedChange={(v) =>
                    select(v ? rows.map((r) => r.key) : [])
                  }
                />
              </TableHead>
              {groups.map((g, i) => (
                <TableHead
                  key={g.name}
                  colSpan={g.columns.length}
                  className={i % 2 ? secondaryGroup : styles.primaryGroup}
                >
                  {g.name}
                </TableHead>
              ))}
            </TableRow>
            <TableRow>
              {columns.map((c) => (
                <TableHead className={styles.column} key={c.title}>
                  {c.title}
                  {c.required && <span className="text-destructive"> *</span>}
                  <span className={styles.unit}>{c.unit}</span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <SortableRow
                id={row.key}
                key={row.key}
                index={i}
                kind={item}
                selected={checked.includes(row.key)}
                move={move}
              >
                <TableCell className="px-0 text-center">
                  <Checkbox
                    className="mx-auto after:-inset-x-2"
                    aria-label={`Select ${item} ${i + 1}`}
                    checked={checked.includes(row.key)}
                    onCheckedChange={(v) =>
                      select(
                        v
                          ? [...checked, row.key]
                          : checked.filter((k) => k !== row.key),
                      )
                    }
                  />
                </TableCell>
                {columns.map((c, j) => {
                  const error = issue(i, c),
                    name = `${c.title}, row ${i + 1}`;
                  const field = c.input;
                  return (
                    <TableCell
                      key={c.title}
                      title={error}
                      className={cn(
                        styles.cell,
                        "h-11 tabular-nums",
                        error && "bg-red-50 ring-2 ring-inset ring-red-300",
                      )}
                    >
                      {c.disabled?.(row) ? (
                        "—"
                      ) : c.render ? (
                        c.render(row, i, name)
                      ) : field !== undefined ? (
                        <Input
                          id={j === firstInput ? gridId + row.key : undefined}
                          aria-label={name}
                          aria-invalid={!!error}
                          placeholder="—"
                          inputMode={c.text ? "text" : "decimal"}
                          value={String(row[field] ?? "")}
                          className={cn(
                            styles.input,
                            c.text && "px-3 text-left",
                          )}
                          onFocus={(e) => e.target.select()}
                          onBlur={editor.endEdit}
                          onChange={(event) =>
                            change(
                              rows.map((r) =>
                                r === row
                                  ? { ...row, [field]: event.target.value }
                                  : r,
                              ),
                              row.key + String(field),
                            )
                          }
                          onKeyDown={(e) => {
                            const delta =
                              e.key === "ArrowUp" ||
                              (e.key === "Enter" && e.shiftKey)
                                ? -1
                                : e.key === "ArrowDown" || e.key === "Enter"
                                  ? 1
                                  : 0;
                            if (delta) {
                              e.preventDefault();
                              const tr = e.currentTarget.closest("tr");
                              const next =
                                delta > 0
                                  ? tr?.nextElementSibling
                                  : tr?.previousElementSibling;
                              next?.children[j + 2]
                                ?.querySelector("input")
                                ?.focus();
                            }
                          }}
                        />
                      ) : null}
                    </TableCell>
                  );
                })}
              </SortableRow>
            ))}
          </TableBody>
        </Table>
      </SortableRows>
      {!rows.length && (
        <p className={styles.empty}>{empty ?? `Add a ${item} to begin.`}</p>
      )}
      {!addInToolbar && addButton}
      <footer className={styles.footer}>
        <span>
          {rows.length} {item}
          {rows.length === 1 ? "" : "s"} · {selected.length} selected
        </span>
        {footer}
      </footer>
    </article>
  );
}
