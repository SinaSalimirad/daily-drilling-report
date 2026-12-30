"use client";
import { assemblyToolSchema } from "@daily-drilling-report/validations";
import { arrayMove } from "@dnd-kit/sortable";
import { ChevronRight, Layers, Plus, SlidersHorizontal } from "lucide-react";
import { Fragment, useState } from "react";
import { useSections } from "@/app/wellbore/_hooks/use-sections";
import { pasteRows } from "@/app/wellbore/_lib/grid";
import { numeric } from "@/app/wellbore/_lib/model";
import { card, layout, Metrics } from "@/components/equipment/geometry";
import { StringLengthWarning } from "@/components/equipment/string-length-warning";
import { toolColors } from "@/components/equipment/tool-body";
import { Workspace } from "@/components/equipment/workspace";
import { GridSelect } from "@/components/grid-select";
import { gridStyles } from "@/components/grid-styles";
import { GridToolbar, SaveDiscard } from "@/components/grid-toolbar";
import { SortableRow, SortableRows } from "@/components/sortable-rows";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useEquipment } from "@/hooks/use-equipment";
import { fmt, operatingErrors, preview, toolName } from "@/lib/equipment";
import type { Part, Scope, Tool } from "@/types/equipment.type";
import { AssemblySchematic } from "./_components/assembly-schematic";
import { BitNozzles } from "./_components/bit-nozzles";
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
import { EquipmentLibrary } from "./_components/library";
import { Checks, OperatingInputs } from "./_components/operating";
import { SubmergedString } from "./_components/submerged-string";
import { newPart, partErrors, surfacePositions } from "./_lib/model";

export default function AssemblyPage() {
  return <Workspace Editor={Editor} />;
}

function Editor(scope: Scope) {
  const { wellId } = scope;
  const sections = useSections(wellId);
  const {
    importLegacy,
    value: equipment,
    commit,
    busy,
    operatingActions,
    editOperating,
    endEdit,
    actions,
  } = useEquipment(scope);
  const { assembly: tools, operating } = equipment;
  const checks = preview(equipment, wellId, sections.data);
  const invalidInputs =
    Object.keys(operatingErrors(equipment.operating)).length > 0;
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
  const result = checks.assembly;
  const dp = result.tools.reduce(
    (sum, t, i) =>
      sum + (tools[i]?.tool === "drill_pipe" ? (t.lengthFt ?? 0) : 0),
    0,
  );
  const byId = new Map(result.tools.map((t) => [t.id, t]));
  // A row without a tool type has no position yet. Do not shift later tools up.
  const firstUnselected = tools.findIndex((t) => t.tool === null);
  const positions = surfacePositions(
    firstUnselected < 0 ? result.tools : result.tools.slice(0, firstUnselected),
  );
  const [missingAtSave, setMissingAtSave] = useState<Set<string>>(new Set());
  const errors = tools.flatMap((tool, i) => {
    const detailed = tool.parts.length > 0;
    const issuesByRow = (detailed ? tool.parts : [tool]).flatMap((row, j) => {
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
    const weight = numeric(tool.weight ?? "");
    if (weight !== null && (!Number.isFinite(weight) || weight <= 0))
      issuesByRow.push({
        id: fieldId(tool.id, "weight"),
        missing: false,
        toolId: tool.id,
        rowId: tool.id,
        message: `Row ${i + 1} · Enter a positive weight in lb/ft.`,
      });
    if (tool.tool === null)
      issuesByRow.unshift({
        id: fieldId(tool.id, "type"),
        missing: true,
        toolId: tool.id,
        rowId: tool.id,
        message: `Row ${i + 1} · Tool type — Select a tool.`,
      });
    return issuesByRow;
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
  function addTool(tool: Tool) {
    commit([...tools, tool]);
    clearSelection();
    select(tool.id);
    requestAnimationFrame(() =>
      document
        .getElementById(fieldId(tool.id, tool.tool ? "length" : "type"))
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  function grid(parentIndex?: number) {
    const parent = parentIndex === undefined ? undefined : tools[parentIndex];
    const metrics = parent ? byId.get(parent.id)?.parts : undefined;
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
    function addComponent() {
      if (!parent) return;
      const row = newPart();
      replace({ ...parent, parts: [...parent.parts, row] });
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
            className="@max-[850px]:block @max-[850px]:[&_colgroup]:hidden @max-[850px]:[&_tbody]:block @max-[850px]:[&_tbody>tr]:flex @max-[850px]:[&_tbody>tr]:flex-wrap @max-[850px]:[&_tbody>tr]:items-center @max-[850px]:[&_td:first-child]:w-14 @max-[850px]:[&_td:nth-child(2)]:w-9 @max-[850px]:[&_td:nth-child(3)]:w-8 @max-[850px]:[&_td:only-child]:w-full! table-fixed border-separate border-spacing-0 text-[13px] [&_tr:focus-within]:bg-emerald-50 [&_th]:whitespace-normal [&_td]:min-w-0 [&_td]:whitespace-normal [&_td]:wrap-anywhere"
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
                      activeColor={
                        current?.tool &&
                        (r.id === active ||
                          r.id === current.id ||
                          parent?.id === active)
                          ? toolColors[current.tool]
                          : undefined
                      }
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
                          <TableCell className="p-0 @max-[850px]:w-[calc(100%-236px)] @max-[410px]:w-[calc(100%-124px)]">
                            <GridSelect
                              id={fieldId(tool.id, "type")}
                              name={`Tool type ${i + 1}`}
                              options={assemblyToolSchema.options}
                              value={tool.tool}
                              placeholder="Select tool"
                              invalid={visibleErrors.has(
                                fieldId(tool.id, "type"),
                              )}
                              label={toolName}
                              onChange={(value) =>
                                replace({ ...tool, tool: value })
                              }
                            />
                          </TableCell>
                          <TableCell
                            className={`${gridStyles.cell} @max-[850px]:w-28 @max-[410px]:w-full`}
                          >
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
                      {tool ? (
                        (["weight", "grade"] as const).map((key) => (
                          <TableCell
                            key={key}
                            className={`${gridStyles.cell} @max-[850px]:w-1/2`}
                          >
                            <span className="hidden text-[11px] text-muted-foreground @max-[850px]:block">
                              {key === "weight" ? "Weight (lb/ft)" : "Grade"}
                            </span>
                            <Input
                              id={fieldId(tool.id, key)}
                              className={gridStyles.input}
                              aria-label={`${key === "weight" ? "Weight" : "Grade"}, tool ${number}`}
                              aria-invalid={visibleErrors.has(
                                fieldId(tool.id, key),
                              )}
                              inputMode={key === "weight" ? "decimal" : "text"}
                              maxLength={key === "weight" ? 64 : 40}
                              placeholder="—"
                              value={tool[key] ?? ""}
                              onBlur={endEdit}
                              onChange={(e) =>
                                replace(
                                  { ...tool, [key]: e.target.value },
                                  tool.id + key,
                                )
                              }
                            />
                          </TableCell>
                        ))
                      ) : (
                        <TableCell
                          className="border-l @max-[850px]:hidden"
                          colSpan={2}
                        />
                      )}
                      <Calculated
                        data={parent ? metrics?.[i] : byId.get(r.id)}
                      />
                    </SortableRow>
                    {open && (
                      <TableRow>
                        <TableCell
                          colSpan={13}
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
        {parent && (
          <div className="flex items-center gap-3 py-1 pl-12">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-emerald-800"
              onClick={addComponent}
            >
              <Plus /> Add component
            </Button>
            <span className="text-xs text-muted-foreground">
              {rows.length} {rows.length === 1 ? "component" : "components"}
            </span>
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <Metrics
        data={tools.length && !errors.length ? result.configured : null}
        pipeLength={dp}
      />
      <div className={layout}>
        <div className="grid min-w-0 gap-4 lg:col-start-2 lg:row-start-1">
          <article className={`${card} @container`} inert={busy}>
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
            <header className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <SlidersHorizontal className="size-4 text-emerald-800" />
                  Operating inputs
                </h2>
                {operatingActions.dirty && (
                  <span className="text-xs font-medium text-amber-700">
                    Unsaved changes
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <SaveDiscard {...operatingActions} invalid={invalidInputs} />
              </div>
            </header>
            <OperatingInputs value={operating} commit={editOperating} />
            <StringLengthWarning assembly={result} editing />
          </article>
          <BitNozzles {...scope} />
          <Checks
            tools={tools}
            value={operating}
            sections={sections}
            result={checks}
          />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:col-start-1 lg:row-start-1">
          <article className={`${card} @container`} inert={busy}>
            <GridToolbar
              title={
                <>
                  <h2 className="mr-2 flex items-center gap-2 font-semibold">
                    <Layers className="size-4 text-emerald-800" />
                    Drill string tools
                  </h2>
                  <Button
                    size="sm"
                    className="bg-[#1b6348] hover:bg-emerald-900"
                    onClick={() =>
                      addTool({ ...newPart(), tool: null, parts: [] })
                    }
                  >
                    <Plus /> Add tool
                  </Button>
                  <EquipmentLibrary add={addTool} />
                </>
              }
              beforeUndo={
                <AssemblySchematic
                  parts={positions}
                  sections={sections.data}
                  failed={sections.isError}
                  tools={tools}
                  active={active}
                  choose={select}
                />
              }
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
            {!tools.length && (
              <p className="border-t px-4 py-5 text-sm text-muted-foreground">
                Add the first tool or choose a size from the equipment library.
              </p>
            )}
            {tools.length > 0 && (
              <>
                {grid()}
                <footer className={gridStyles.footer}>
                  <span>
                    {tools.length} tool{tools.length === 1 ? "" : "s"} ·{" "}
                    {checked.size} selected
                  </span>
                  {positions.length > 0 && firstUnselected < 0 && (
                    <span>
                      Preview · Top MD <b>{fmt(positions[0]?.topFt)} ft</b> ·
                      Bottom MD <b>{fmt(positions.at(-1)?.bottomFt)} ft</b>
                    </span>
                  )}
                </footer>
              </>
            )}
          </article>
          <SubmergedString
            assembly={result}
            tools={tools}
            active={active}
            choose={(toolId, id) => {
              expand(toolId);
              select(id);
              requestAnimationFrame(() =>
                document.getElementById(fieldId(id, "length"))?.focus(),
              );
            }}
          />
        </div>
      </div>
    </>
  );
}
