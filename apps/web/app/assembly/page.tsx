"use client";
import { assemblyToolSchema } from "@daily-drilling-report/validations";
import { arrayMove } from "@dnd-kit/sortable";
import { ChevronRight, Plus } from "lucide-react";
import { Fragment, useState } from "react";
import { useSections } from "@/app/wellbore/_hooks/use-sections";
import { pasteRows } from "@/app/wellbore/_lib/grid";
import { identify, Metrics } from "@/components/equipment/geometry";
import { Workspace } from "@/components/equipment/workspace";
import { GridSelect } from "@/components/grid-select";
import { gridStyles } from "@/components/grid-styles";
import { GridToolbar } from "@/components/grid-toolbar";
import { SortableRow, SortableRows } from "@/components/sortable-rows";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useEquipment } from "@/hooks/use-equipment";
import { fmt, preview, toolName } from "@/lib/equipment";
import type { Part, Scope, Tool } from "@/types/equipment.type";
import { AssemblySchematic } from "./_components/assembly-schematic";
import {
  Calculated,
  GeometryColumns,
  GeometryHeader,
} from "./_components/columns";
import {
  Combined,
  columns,
  combine,
  Dimensions,
  fieldId,
} from "./_components/dimensions";
import { newPart, partErrors, surfacePositions } from "./_lib/model";

export default function AssemblyPage() {
  return <Workspace assembly Editor={Editor} />;
}

function Editor(scope: Scope) {
  const { wellId } = scope;
  const sections = useSections(wellId);
  const {
    importLegacy,
    value: tools,
    commit,
    endEdit,
    equipment,
    actions,
  } = useEquipment(scope, "assembly");
  // Keep the action targets separate from inherited checkmarks. Selecting
  // a tool copies it once, while selecting its only component copies that part.
  const [targets, setTargets] = useState<Set<string>>(new Set());
  const allRows = tools.flatMap((tool) => [tool, ...tool.parts]);
  const selection = allRows.filter((row) => targets.has(row.id));
  const checked = new Set<string>();
  const mixed = new Set<string>();
  for (const tool of tools) {
    if (targets.has(tool.id)) {
      checked.add(tool.id);
      for (const part of tool.parts) checked.add(part.id);
    } else {
      const selectedParts = tool.parts.filter((part) => targets.has(part.id));
      for (const part of selectedParts) checked.add(part.id);
      if (!selectedParts.length) continue;
      if (selectedParts.length === tool.parts.length) checked.add(tool.id);
      else mixed.add(tool.id);
    }
  }
  function clearSelection() {
    setTargets(new Set());
  }
  function toggle(tool: Tool, id: string, value: boolean) {
    const next = new Set(targets);
    if (id === tool.id) {
      for (const part of tool.parts) next.delete(part.id);
    } else if (next.delete(tool.id)) {
      for (const part of tool.parts) next.add(part.id);
    }
    if (value) next.add(id);
    else next.delete(id);
    setTargets(next);
  }
  function remove() {
    const remaining: Tool[] = [];
    for (const tool of tools) {
      if (checked.has(tool.id)) continue;
      const parts = tool.parts.filter((part) => !checked.has(part.id));
      remaining.push({ ...tool, parts });
    }
    commit(remaining);
    clearSelection();
  }
  function duplicate() {
    const copy = (p: Part) => ({ ...p, id: crypto.randomUUID() });
    const source = selection[0];
    if (!source) return;
    const toolIndex = tools.findIndex((t) => t.id === source.id);
    if (toolIndex >= 0) {
      const tool = tools[toolIndex];
      const clone = {
        ...copy(tool),
        tool: tool.tool,
        parts: tool.parts.map(copy),
      };
      const next = tools.slice();
      next.splice(toolIndex + 1, 0, clone);
      commit(next);
      select(clone.id);
    } else {
      const parent = tools.find((t) => t.parts.includes(source));
      if (!parent) return;
      const part = copy(source);
      const parts = parent.parts.slice();
      parts.splice(parts.indexOf(source) + 1, 0, part);
      replace({ ...parent, parts });
      expand(parent.id);
      select(part.id);
    }
    clearSelection();
  }
  const [selected, select] = useState("");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  function expand(id: string) {
    setCollapsed((ids) => ids.filter((value) => value !== id));
  }
  const current =
    tools.find(
      (t) => t.id === selected || t.parts.some((p) => p.id === selected),
    ) ?? tools[0];
  const active =
    current?.parts.find((p) => p.id === selected)?.id ?? current?.id ?? "";
  const result = preview(equipment, wellId).assembly;
  const positions = surfacePositions(result.tools);
  const item =
    result.tools.find((t) => t.id === active) ??
    positions.find((p) => p.id === active);
  const [missingAtSave, setMissingAtSave] = useState<Set<string>>(new Set());
  const errors = tools.flatMap((tool, i) => {
    const detailed = tool.parts.length > 0;
    return (detailed ? tool.parts : [tool]).flatMap((row, j) => {
      const issues = partErrors(row, detailed);
      const number = detailed ? `${i + 1}.${j + 1}` : String(i + 1);
      return columns.flatMap(({ id: key, label }) => {
        const message = issues[key];
        return message
          ? [
              {
                id: fieldId(row.id, key),
                missing: !row[key].trim(),
                toolId: tool.id,
                rowId: row.id,
                message: `Row ${number} · ${label} — ${message}`,
              },
            ]
          : [];
      });
    });
  });
  const visibleErrors = new Map(
    errors
      .filter((error) => !error.missing || missingAtSave.has(error.id))
      .map((error) => [error.id, error]),
  );
  function focusError(error: (typeof errors)[number]) {
    expand(error.toolId);
    select(error.rowId);
    requestAnimationFrame(() => document.getElementById(error.id)?.focus());
  }
  function save() {
    setMissingAtSave(
      new Set(errors.filter((error) => error.missing).map((error) => error.id)),
    );
    if (!errors.length) {
      clearSelection();
      return actions.save();
    }
    const invalidTools = new Set(errors.map((error) => error.toolId));
    setCollapsed((ids) => ids.filter((id) => !invalidTools.has(id)));
    focusError(errors[0]);
  }
  function replace(tool: Tool, group?: string) {
    commit(
      tools.map((t) => (t.id === tool.id ? tool : t)),
      group,
    );
  }
  function detail(t: Tool) {
    expand(t.id);
    const first = {
      ...newPart(),
      length: t.length,
      od: t.od,
      bore: t.bore,
    };
    replace({ ...t, length: "", od: "", bore: "", parts: [first] });
    select(t.id);
  }
  function simplify(t: Tool) {
    const { length, od, bore } = combine(t.parts);
    replace({
      ...t,
      parts: [],
      length,
      od: od === "Varies" ? "" : od,
      bore: bore === "Varies" ? "" : bore,
    });
    select(t.id);
    clearSelection();
  }
  function grid(parentIndex?: number) {
    const parent = parentIndex === undefined ? undefined : tools[parentIndex];
    const metrics =
      parentIndex === undefined
        ? result.tools
        : result.tools[parentIndex].parts;
    const rows = parent ? parent.parts : tools;
    const kind = parent ? "component" : "tool";
    function update(next: Part[], group?: string) {
      if (missingAtSave.size) {
        const pending = new Set(missingAtSave);
        for (const row of next) {
          for (const { id: key } of columns) {
            if (row[key].trim()) pending.delete(fieldId(row.id, key));
          }
        }
        if (pending.size !== missingAtSave.size) setMissingAtSave(pending);
      }
      if (parent) replace({ ...parent, parts: next }, group);
      else commit(next as Tool[], group);
    }
    function move(from: number, to: number) {
      if (rows[from] && rows[to]) update(arrayMove(rows, from, to));
    }
    function add() {
      const row = newPart();
      if (parent) replace({ ...parent, parts: [...parent.parts, row] });
      else commit([...tools, { ...row, tool: "drill_collar", parts: [] }]);
      clearSelection();
      select(row.id);
    }
    return (
      <>
        <SortableRows ids={rows.map((r) => r.id)} move={move}>
          <Table
            aria-label={
              parentIndex !== undefined
                ? `Components of tool ${parentIndex + 1}`
                : "Assembly tools"
            }
            className={`${gridStyles.table} [&_tr:focus-within]:bg-emerald-50`}
          >
            <GeometryColumns nested={!!parent} />
            {!parent && (
              <GeometryHeader
                total={allRows.length}
                count={checked.size}
                onSelectAll={(value) =>
                  setTargets(new Set(value ? tools.map((tool) => tool.id) : []))
                }
              />
            )}
            <TableBody
              className={parent ? "[&>tr>td:first-child]:pl-4" : undefined}
            >
              {rows.map((r, i) => {
                const number =
                  parentIndex === undefined
                    ? String(i + 1)
                    : `${parentIndex + 1}.${i + 1}`;
                const tool = parent ? null : tools[i];
                const open = !!tool?.parts.length && !collapsed.includes(r.id);
                return (
                  <Fragment key={r.id}>
                    <SortableRow
                      id={r.id}
                      index={i}
                      kind={kind}
                      number={number}
                      selected={checked.has(r.id)}
                      activate={select}
                      move={move}
                    >
                      <TableCell className="px-0 text-center">
                        <Checkbox
                          aria-label={`Select ${kind} ${number}`}
                          checked={checked.has(r.id)}
                          indeterminate={mixed.has(r.id)}
                          onCheckedChange={(value) =>
                            toggle(parent ?? tools[i], r.id, value)
                          }
                        />
                      </TableCell>
                      <TableCell className="p-0 text-center">
                        {!!tool?.parts.length && (
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            aria-label={`Toggle components for tool ${i + 1}`}
                            aria-expanded={open}
                            aria-controls={open ? `parts-${r.id}` : undefined}
                            onClick={() => {
                              select(r.id);
                              if (open) setCollapsed((ids) => [...ids, r.id]);
                              else expand(r.id);
                            }}
                          >
                            <ChevronRight
                              className={
                                open
                                  ? "rotate-90 text-emerald-800"
                                  : "text-emerald-800"
                              }
                            />
                          </Button>
                        )}
                      </TableCell>
                      {tool && (
                        <>
                          <TableCell className="p-0">
                            <GridSelect
                              name={`Tool type ${i + 1}`}
                              options={assemblyToolSchema.options}
                              value={tool.tool}
                              label={toolName}
                              onChange={(value) =>
                                replace({ ...tool, tool: value })
                              }
                            />
                          </TableCell>
                          <TableCell className={gridStyles.cell}>
                            <GridSelect
                              name={`Geometry ${i + 1}`}
                              value={tool.parts.length ? "Detailed" : "Simple"}
                              options={["Simple", "Detailed"] as const}
                              label={(mode) => mode}
                              description={(mode) =>
                                mode === "Simple"
                                  ? "One set of dimensions"
                                  : "One or more components"
                              }
                              onChange={(mode) =>
                                mode === "Detailed"
                                  ? detail(tool)
                                  : simplify(tool)
                              }
                            />
                          </TableCell>
                        </>
                      )}
                      {tool?.parts.length ? (
                        <Combined parts={tool.parts} />
                      ) : (
                        <Dimensions
                          row={r}
                          number={number}
                          component={!!parent}
                          errors={visibleErrors}
                          endEdit={endEdit}
                          paste={(col, text) => {
                            const count = text.split("\n").length;
                            if (
                              !parent &&
                              tools
                                .slice(i, i + count)
                                .some((t) => t.parts.length)
                            )
                              throw Error(
                                "Edit detailed dimensions in the components table.",
                              );
                            update(pasteRows(rows, columns, i, col, text));
                          }}
                          change={(patch, group) =>
                            update(
                              rows.map((p) =>
                                p === r ? { ...p, ...patch } : p,
                              ),
                              group,
                            )
                          }
                        />
                      )}
                      <Calculated data={metrics[i]} />
                    </SortableRow>
                    {open && (
                      <TableRow>
                        <TableCell
                          colSpan={11}
                          id={`parts-${r.id}`}
                          className="border-b bg-background p-0"
                        >
                          {grid(i)}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </SortableRows>
        {!rows.length && (
          <p className={gridStyles.empty}>Add a tool to start the assembly.</p>
        )}
        <div
          className={parent ? "flex items-center gap-3 py-1 pl-12" : undefined}
        >
          <Button
            variant="ghost"
            size={parent ? "sm" : "default"}
            className={parent ? "text-xs text-emerald-800" : gridStyles.add}
            onClick={() => add()}
          >
            <Plus />
            Add {kind}
          </Button>
          {parent && (
            <span className="text-xs text-muted-foreground">
              {rows.length} {rows.length === 1 ? "component" : "components"}
            </span>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <Metrics
        data={tools.length && !errors.length ? result.configured : null}
        length="Assembly length"
      />
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <article className={gridStyles.panel} inert={actions.busy}>
            {importLegacy && (
              <Button
                className="m-2"
                variant="outline"
                size="sm"
                onClick={importLegacy}
              >
                Load browser draft for selected date
              </Button>
            )}
            <GridToolbar
              title="Assembly tools"
              item="row"
              count={selection.length}
              {...actions}
              save={save}
              remove={remove}
              duplicate={duplicate}
              discard={() => {
                clearSelection();
                setMissingAtSave(new Set());
                actions.discard();
              }}
              undo={() => {
                clearSelection();
                actions.undo();
              }}
              redo={() => {
                clearSelection();
                actions.redo();
              }}
            />
            {visibleErrors.size > 0 && (
              <div
                role="alert"
                className="mx-4 mb-3 max-h-32 overflow-y-auto rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-destructive"
              >
                <p className="font-semibold">
                  {visibleErrors.size}{" "}
                  {visibleErrors.size === 1 ? "cell needs" : "cells need"}{" "}
                  attention before saving
                </p>
                <ul>
                  {Array.from(visibleErrors.values(), (error) => (
                    <li key={error.id}>
                      <button
                        type="button"
                        className="py-1 text-left hover:underline"
                        id={`${error.id}-error`}
                        onClick={() => focusError(error)}
                      >
                        {error.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {grid()}
            <footer className={gridStyles.footer}>
              <span>
                {tools.length} tool{tools.length === 1 ? "" : "s"} ·{" "}
                {checked.size} selected
              </span>
              {positions.length > 0 && (
                <span>
                  Preview · Top MD <b>0 ft</b> · Bottom MD{" "}
                  <b>{fmt(positions.at(-1)?.bottomFt)} ft</b>
                </span>
              )}
            </footer>
          </article>
          {item && <Metrics title={identify(tools, active)} data={item} />}
        </div>
        <AssemblySchematic
          parts={positions}
          sections={sections.data}
          failed={sections.isError}
          tools={tools}
          active={active}
          choose={(id) => {
            const parent = tools.find((t) => t.parts.some((p) => p.id === id));
            if (parent) expand(parent.id);
            select(id);
            requestAnimationFrame(() =>
              document.getElementById(fieldId(id, "length"))?.focus(),
            );
          }}
        />
      </div>
    </>
  );
}
