"use client";
import Link from "next/link";
import { useState } from "react";
import { numeric } from "@/app/wellbore/_lib/model";
import {
  card,
  heading,
  layout,
  Metrics,
  Schematic,
} from "@/components/equipment/geometry";
import { Workspace } from "@/components/equipment/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEquipment } from "@/hooks/use-equipment";
import { fmt, operatingErrors, preview } from "@/lib/equipment";
import type { Scope } from "@/types/equipment.type";
import { useSections } from "../wellbore/_hooks/use-sections";
import { EditFooter } from "./_components/edit-footer";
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
  const [active, choose] = useState("");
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
  const length = inserted?.lengthFt;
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
          <article className={card} inert={actions.busy}>
            <header className={heading}>
              <h2 className="font-semibold">Operating inputs</h2>
              {importLegacy && (
                <Button variant="outline" size="sm" onClick={importLegacy}>
                  Load browser draft for selected date
                </Button>
              )}
            </header>
            <div className="grid gap-4 border-t p-4 sm:grid-cols-3">
              {inputs.map(([key, name, unit]) => (
                <label
                  htmlFor={key}
                  key={key}
                  className="space-y-2 text-xs font-medium"
                >
                  <span>{name}</span>
                  <div className="relative">
                    <Input
                      id={key}
                      aria-label={name}
                      inputMode="decimal"
                      placeholder="—"
                      className="h-10 pr-10 tabular-nums"
                      value={value[key]}
                      aria-invalid={!!errors[key]}
                      onBlur={endEdit}
                      onChange={(e) =>
                        commit({ ...value, [key]: e.target.value }, key)
                      }
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center font-normal text-muted-foreground">
                      {unit}
                    </span>
                  </div>
                  {errors[key] && (
                    <span role="alert" className="text-destructive">
                      {errors[key]}
                    </span>
                  )}
                </label>
              ))}
            </div>
            <div className="space-y-3 border-t bg-zinc-50 p-4 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Submerged string</h3>
                <span>{fmt(length)} ft</span>
              </div>
              {!!length && (
                <div className="h-2 overflow-hidden rounded-full bg-sky-500">
                  <div
                    className="h-full bg-emerald-700"
                    style={{ width: `${((pipe ?? 0) / length) * 100}%` }}
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-4">
                <span className="text-emerald-900">
                  Drill pipe · {fmt(pipe)} ft
                </span>
                <span className="text-sky-800">
                  Assembly ·{" "}
                  {fmt(length != null && pipe !== null ? length - pipe : null)}{" "}
                  ft
                </span>
                <span>Below bit · {fmt(below)} ft</span>
              </div>
              {!!numeric(value.start) && (
                <p>
                  Full pipe length starts at surface. Volumes start at return
                  MD.
                </p>
              )}
            </div>
            <EditFooter actions={actions} invalid={invalid} />
          </article>
          <Intervals
            parts={parts}
            tools={tools}
            active={active}
            choose={choose}
          />
        </div>
        <div className="grid min-w-0 gap-5">
          <Schematic
            string
            parts={parts}
            tools={tools}
            active={active}
            choose={choose}
          />
          <article className={card}>
            <header className={heading}>
              <h2 className="font-semibold">Geometry checks</h2>
              <Link
                className="text-xs text-emerald-800 hover:underline"
                href="/wellbore"
              >
                Wellbore ↗
              </Link>
            </header>
            <div
              className="space-y-2 border-t p-4 text-sm text-muted-foreground"
              aria-live="polite"
            >
              <p>
                Annular volume ·{" "}
                <strong className="text-foreground">
                  {fmt(annularBbl)} bbl
                </strong>
              </p>
              {sections.isError ? (
                <Button
                  variant="outline"
                  onClick={() => void sections.refetch()}
                >
                  Retry loading sections
                </Button>
              ) : sections.isPending ? (
                <p>Loading sections…</p>
              ) : (
                !notes.length && (
                  <p className="text-emerald-800">
                    {length
                      ? "No geometry issues detected."
                      : "No submerged length."}
                  </p>
                )
              )}
              {notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
