import { ArrowUpRight, ChartPie, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import type { useSections } from "@/app/wellbore/_hooks/use-sections";
import { numeric } from "@/app/wellbore/_lib/model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmt, operatingErrors, type Result } from "@/lib/equipment";
import type { Operating, Tool } from "@/types/equipment.type";

const inputs = [
  ["bit", "Bit MD", "ft"],
  ["total", "Total MD", "ft"],
  ["start", "Surface return MD", "ft"],
  ["pressure", "Standpipe pressure", "psi"],
] as const;

export function OperatingInputs({
  value,
  commit,
}: {
  value: Operating;
  commit: (next: Operating) => void;
}) {
  const errors = operatingErrors(value);
  return (
    <div className="grid gap-4 border-t p-4 @min-[340px]:grid-cols-2 @min-[620px]:grid-cols-4">
      {inputs.map(([key, name, unit]) => (
        <div key={key} className="min-w-0 space-y-1.5">
          <label htmlFor={key} className="block text-xs font-medium">
            {name}
          </label>
          <div className="relative">
            <Input
              maxLength={64}
              id={key}
              inputMode="decimal"
              placeholder="—"
              className="h-9 pr-11 tabular-nums focus-visible:border-emerald-700 focus-visible:ring-emerald-700/15"
              value={value[key]}
              aria-invalid={!!errors[key]}
              aria-describedby={errors[key] ? `${key}-error` : undefined}
              onChange={(e) => commit({ ...value, [key]: e.target.value })}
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
  );
}
export function Checks({
  tools,
  value,
  result,
  sections,
}: {
  tools: Tool[];
  value: Operating;
  result: Result;
  sections: ReturnType<typeof useSections>;
}) {
  const { assembly, bore, annularBbl, diagnostics } = result;
  const { inserted } = assembly;
  const parts = inserted?.parts ?? [];
  const length = inserted?.lengthFt;
  const pipeIds = new Set(
    tools.filter((t) => t.tool === "drill_pipe").map((t) => t.id),
  );
  const pipe = inserted
    ? parts.reduce(
        (sum, p) =>
          sum +
          (p.assemblyId && pipeIds.has(p.assemblyId) ? (p.lengthFt ?? 0) : 0),
        0,
      )
    : null;
  const assemblyLength = length != null && pipe !== null ? length - pipe : null;
  const errors = operatingErrors(value);
  const invalid = !!Object.keys(errors).length;
  const bit = numeric(value.bit),
    td = numeric(value.total);
  const below = bit !== null && td !== null && !invalid ? td - bit : null;
  const notes: string[] = [];
  if (!tools.length) notes.push("Add tools to model the string.");
  if (tools.some((t) => !t.tool) || assembly.configured.lengthFt === null)
    notes.push("Complete tool types and lengths to check the string.");
  else if (assembly.lengthDifferenceFt)
    notes.push(
      "Match the string length to Bit MD to calculate submerged volumes.",
    );
  if (invalid) notes.push("Correct the highlighted inputs.");
  if (bit === null) notes.push("Enter bit MD to evaluate the string.");
  if (td === null) notes.push("Enter total MD to check hole coverage.");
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
    <aside className="min-w-0 overflow-hidden rounded-xl border bg-background shadow-xs">
      <div className="space-y-4 p-4 tabular-nums">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <ChartPie className="size-4 text-sky-700" />
            Submerged summary
          </h2>
          <span className="rounded-md bg-sky-50 px-2 py-1 text-sm font-semibold text-sky-900">
            {fmt(length)} ft
          </span>
        </div>
        {length != null && length > 0 && pipe !== null && (
          <div className="h-2 overflow-hidden rounded-full bg-sky-600">
            <div
              className="h-full bg-emerald-700"
              style={{ width: `${(pipe / length) * 100}%` }}
            />
          </div>
        )}
        {(inserted || below !== null) && (
          <dl className="grid gap-2.5 text-sm">
            {(
              [
                ["Drill pipe", pipe, "ft", "bg-emerald-700"],
                ["BHA", assemblyLength, "ft", "bg-sky-600"],
                ["Below bit", below, "ft"],
                ["Internal volume", inserted?.internalBbl, "bbl"],
                ["Steel displacement", inserted?.steelBbl, "bbl"],
                ["Closed displacement", inserted?.closedBbl, "bbl"],
                ["Annular volume", annularBbl, "bbl"],
              ] as const
            ).map(
              ([label, amount, unit, color]) =>
                (inserted || amount != null) && (
                  <div
                    key={label}
                    className="flex flex-wrap items-center justify-between gap-1"
                  >
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      {color && (
                        <span className={`size-2 rounded-full ${color}`} />
                      )}
                      {label}
                    </dt>
                    <dd className="font-medium">
                      {fmt(amount)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        {unit}
                      </span>
                    </dd>
                  </div>
                ),
            )}
          </dl>
        )}
        {inserted && !!numeric(value.start) && (
          <p className="text-xs text-muted-foreground">
            Submerged volumes start at return MD ({fmt(numeric(value.start))}{" "}
            ft).
          </p>
        )}
      </div>
      <section
        className="space-y-2 border-t bg-zinc-50/70 px-4 py-3 text-xs"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h3 className="font-semibold">Geometry checks</h3>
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
              {length ? "No geometry issues detected." : "No submerged length."}
            </p>
          )
        )}
        {notes.map((note) => (
          <p key={note} className="flex items-start gap-1.5 text-amber-800">
            <Info className="mt-px size-3.5 shrink-0" />
            {note}
          </p>
        ))}
      </section>
    </aside>
  );
}
