"use client";
import { ArrowUpRight, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { numeric } from "@/app/wellbore/_lib/model";
import { card, layout, Metrics } from "@/components/equipment/geometry";
import { ToolSchematic } from "@/components/equipment/tool-schematic";
import { Workspace } from "@/components/equipment/workspace";
import { EditToolbar } from "@/components/grid-toolbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEquipment } from "@/hooks/use-equipment";
import { fmt, operatingErrors, preview } from "@/lib/equipment";
import { cn } from "@/lib/utils";
import type { Scope } from "@/types/equipment.type";
import { useSections } from "../wellbore/_hooks/use-sections";
import { Intervals } from "./_components/intervals";

const inputs = [
  ["bit", "Bit MD", "ft"],
  ["total", "Total MD", "ft"],
  ["start", "Surface return MD", "ft"],
  ["od", "Drill pipe OD", "in"],
  ["bore", "Drill pipe ID", "in"],
  ["pressure", "Standpipe pressure", "psi"],
] as const;
export default function DrillStringPage() {
  return <Workspace Editor={Editor} />;
}

function Editor(scope: Scope) {
  const { wellId } = scope;
  const { value, commit, endEdit, equipment, actions, importLegacy } =
    useEquipment(scope, "operating");
  const [active, setActive] = useState("");
  const [bhaOnly, setBhaOnly] = useState(false);
  const [wellbore, setWellbore] = useState(true);
  const sections = useSections(wellId);
  const tools = equipment.assembly;
  const errors = operatingErrors(value);
  const invalid = !!Object.keys(errors).length;
  const { assembly, bore, annularBbl, diagnostics } = preview(
    equipment,
    wellId,
    sections.data,
  );
  const { inserted, uniformInsertedFt: pipe, uniformFullFt } = assembly;
  const parts = inserted?.parts ?? [];
  const bha = parts.filter((p) => p.assemblyId);
  const pipeId = parts.find((p) => !p.assemblyId)?.id;
  const canFocus = bha.length > 0 && !!pipeId;
  const focus = canFocus && bhaOnly;
  function choose(id: string) {
    if (id === pipeId) setBhaOnly(false);
    setActive(id);
  }
  const length = inserted?.lengthFt;
  const assemblyLength = length != null && pipe !== null ? length - pipe : null;
  const bit = numeric(value.bit),
    td = numeric(value.total);
  const below =
    bit !== null && td !== null && !errors.total && !errors.bit
      ? td - bit
      : null;
  const notes: string[] = [];
  if (!tools.length)
    notes.push("No assembly saved. Only drill pipe is modeled.");
  if (invalid) notes.push("Correct the highlighted inputs.");
  if (bit === null) notes.push("Enter bit MD to evaluate the string.");
  if (td === null) notes.push("Enter total MD to check hole coverage.");
  if (assembly.partiallyInserted)
    notes.push(
      "Part of the assembly is above the return. Volumes include only submerged components.",
    );
  if (inserted?.passage === "blocked")
    notes.push("Zero ID blocks the internal passage.");
  if (parts.some((p) => p.idIn === null))
    notes.push("Missing ID prevents internal and steel volume totals.");
  if (parts.some((p) => p.odIn === null))
    notes.push("Enter pipe OD to calculate displacement and clearance.");
  if (diagnostics.some((d) => d.startsWith("invalid:clearance")))
    notes.push("String OD reaches or exceeds the available bore diameter.");
  if (
    sections.data &&
    (!sections.data.length ||
      (!bore.toBit && inserted) ||
      (td !== null && !bore.toTotal))
  )
    notes.push("Check wellbore coverage, section boundaries and diameters.");
  if (bore.diagnostics.some((d) => d.startsWith("unverified:od")))
    notes.push("Missing casing OD limits geometry checks.");
  return (
    <>
      <Metrics
        length="Drill pipe length"
        data={inserted ? { ...inserted, lengthFt: uniformFullFt } : null}
      />
      <div className={layout}>
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <article className={cn(card, "@container")} inert={actions.busy}>
            <EditToolbar
              title="Operating inputs"
              {...actions}
              invalid={invalid}
            />
            {importLegacy && (
              <Button
                className="mx-4 mb-3"
                variant="outline"
                size="sm"
                onClick={importLegacy}
              >
                Load browser draft for selected date
              </Button>
            )}
            <div className="grid gap-4 border-t p-4 @min-[340px]:grid-cols-2 @min-[520px]:grid-cols-3">
              {inputs.map(([key, name, unit]) => (
                <div key={key} className="min-w-0 space-y-1.5">
                  <label htmlFor={key} className="block text-xs font-medium">
                    {name}
                  </label>
                  <div className="relative">
                    <Input
                      id={key}
                      inputMode="decimal"
                      placeholder="—"
                      className="h-9 pr-11 tabular-nums focus-visible:border-emerald-700 focus-visible:ring-emerald-700/15"
                      value={value[key]}
                      aria-invalid={!!errors[key]}
                      aria-describedby={
                        errors[key] ? `${key}-error` : undefined
                      }
                      onBlur={endEdit}
                      onChange={(e) =>
                        commit({ ...value, [key]: e.target.value }, key)
                      }
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                      {unit}
                    </span>
                  </div>
                  {errors[key] && (
                    <p
                      id={`${key}-error`}
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors[key]}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="space-y-3 border-t bg-zinc-50 p-4 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Submerged string</h3>
                <span>
                  <b>{fmt(length)}</b> ft
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
                {!!length && (
                  <div className="flex h-full bg-sky-600">
                    <div
                      className="bg-emerald-700"
                      style={{ width: `${((pipe ?? 0) / length) * 100}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-700" />
                  Drill pipe <b>{fmt(pipe)} ft</b>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-sky-600" />
                  Assembly <b>{fmt(assemblyLength)} ft</b>
                </span>
                <span className="ml-auto">
                  Below bit <b>{fmt(below)} ft</b>
                </span>
              </div>
              {!!numeric(value.start) && (
                <p className="text-muted-foreground">
                  Full pipe length starts at surface. Volumes start at return
                  MD.
                </p>
              )}
            </div>
            <section
              className="space-y-2 border-t px-4 py-3 text-xs"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h3 className="font-semibold">Geometry checks</h3>
                <span className="tabular-nums">
                  Annular volume <strong>{fmt(annularBbl)} bbl</strong>
                </span>
                <Link
                  className="ml-auto flex items-center gap-1 font-medium text-emerald-800 hover:underline"
                  href="/wellbore"
                >
                  Wellbore <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
              {sections.isError ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void sections.refetch()}
                >
                  Retry loading sections
                </Button>
              ) : sections.isPending ? (
                <p>Loading sections…</p>
              ) : (
                !notes.length && (
                  <p className="flex items-center gap-1.5 text-emerald-800">
                    <CircleCheck className="size-3.5" />
                    {length
                      ? "No geometry issues detected."
                      : "No submerged length."}
                  </p>
                )
              )}
              {notes.map((note) => (
                <p
                  key={note}
                  className="flex items-start gap-1.5 text-amber-800"
                >
                  <Info className="mt-px size-3.5 shrink-0" />
                  {note}
                </p>
              ))}
            </section>
          </article>
          <Intervals
            parts={parts}
            tools={tools}
            active={active}
            choose={choose}
          />
        </div>
        <aside className="min-w-0">
          <ToolSchematic
            view={focus ? "bha" : "string"}
            controls={
              canFocus && (
                <Button
                  size="xs"
                  variant="outline"
                  aria-pressed={focus}
                  onClick={() => {
                    if (!focus && active === pipeId) setActive("");
                    setBhaOnly(!focus);
                  }}
                >
                  {focus ? "Full string" : "BHA only"}
                </Button>
              )
            }
            sections={sections.data}
            wellbore={wellbore}
            onWellboreChange={setWellbore}
            parts={focus ? bha : parts}
            tools={tools}
            active={active}
            choose={choose}
          />
        </aside>
      </div>
    </>
  );
}
