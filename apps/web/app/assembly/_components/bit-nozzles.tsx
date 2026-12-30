"use client";
import { calculateBitHydraulics } from "@daily-drilling-report/calc";
import {
  assemblyBitDiameter,
  type BitResponse,
  deleteBitSchema,
  saveBitSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import { Aperture, Trash2 } from "lucide-react";
import { numeric } from "@/app/wellbore/_lib/model";
import { card, heading } from "@/components/equipment/geometry";
import { RecordGrid } from "@/components/records/grid";
import { useReport } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { bits, type Scope } from "@/lib/records";
import { cn } from "@/lib/utils";
import type { Scope as AssemblyScope } from "@/types/equipment.type";

type Nozzle = { key: string; size: string; count: string };
function create(source?: Nozzle): Nozzle {
  return {
    size: source?.size ?? "",
    count: source?.count ?? "1",
    key: crypto.randomUUID(),
  };
}
function area(rows: Nozzle[]) {
  return calculateBitHydraulics({
    flowGpm: null,
    mudWeightPpg: null,
    nozzles: rows.map(group),
  }).tfaIn2;
}
function group(row: Nozzle) {
  return { size: numeric(row.size), count: numeric(row.count) };
}
const fields = [
  ["bit_type", "Bit type", "", false],
  ["discharge_coefficient", "Discharge coefficient", "Cd", true],
  ["known_tfa_in2", "Known TFA", "in²", false],
] as const;
function BitEditor({
  scope,
  bit,
  diameter,
}: {
  scope: Scope;
  bit: BitResponse["bit"];
  diameter: number | null;
}) {
  const initial = {
    bit_type: bit?.bit_type ?? "",
    discharge_coefficient: String(bit?.discharge_coefficient ?? 0.95),
    known_tfa_in2: String(bit?.known_tfa_in2 ?? ""),
    nozzles:
      bit?.nozzles.map((g) => ({
        key: g.id,
        size: String(g.size),
        count: String(g.count),
      })) ?? [],
    remove: false,
  };
  const revision = bit?.revision ?? null;
  const editor = useRecordEditor(scope, bits, initial, revision, (v) =>
    v.remove
      ? deleteBitSchema.safeParse({ ...scope, revision })
      : saveBitSchema.safeParse(
          {
            ...scope,
            revision,
            bit: {
              bit_type: v.bit_type.trim() || null,
              diameter_in: diameter,
              discharge_coefficient: numeric(v.discharge_coefficient),
              known_tfa_in2: numeric(v.known_tfa_in2),
              nozzles: v.nozzles.map(group),
            },
          },
          { reportInput: true },
        ),
  );
  const { value, change } = editor;
  const known = numeric(value.known_tfa_in2);
  const total = known ?? area(value.nozzles);
  return (
    <>
      <article className={card} inert={editor.actions.busy}>
        <header className={heading}>
          <h2 className="font-semibold">Bit settings</h2>
          {bit && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => change({ ...value, remove: !value.remove })}
            >
              <Trash2 />
              {value.remove ? "Keep settings" : "Clear settings"}
            </Button>
          )}
        </header>
        {value.remove ? (
          <p className="px-4 pb-4 text-sm text-destructive">
            Saving will clear the nozzle settings for this well or report. The
            Drill Bit row stays in Assembly.
          </p>
        ) : (
          <div className="grid gap-4 px-4 pb-5 sm:grid-cols-3">
            <p className="text-sm text-muted-foreground sm:col-span-3">
              Assembly bit diameter{" "}
              <strong className="text-foreground">{fmt(diameter)} in</strong>
            </p>
            {fields.map(([key, title, unit, required]) => {
              const error = editor.errors.get(`bit.${key}`);
              return (
                <div key={key} className="space-y-1.5">
                  <label htmlFor={key} className="block text-xs font-medium">
                    {title}{" "}
                    {required && <span className="text-destructive">*</span>}
                  </label>
                  <div className="relative">
                    <Input
                      id={key}
                      inputMode={unit ? "decimal" : "text"}
                      required={required}
                      value={value[key]}
                      placeholder={unit ? "—" : "e.g. PDC"}
                      className={cn("pr-10 tabular-nums", error && "bg-red-50")}
                      aria-invalid={!!error}
                      onBlur={editor.endEdit}
                      onChange={(event) =>
                        change({ ...value, [key]: event.target.value }, key)
                      }
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                      {unit}
                    </span>
                  </div>
                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              );
            })}
          </div>
        )}
      </article>
      <RecordGrid<Nozzle>
        title="Nozzle groups"
        item="group"
        rows={value.remove ? [] : value.nozzles}
        path="bit.nozzles"
        change={(nozzles, field) =>
          change({ ...value, nozzles, remove: false }, field)
        }
        create={create}
        editor={{
          ...editor,
          actions: {
            ...editor.actions,
            invalid:
              editor.actions.invalid || (!value.remove && diameter === null),
          },
        }}
        empty={
          value.remove
            ? "Bit marked for removal."
            : "Enter a known TFA or add at least one group of matching nozzles."
        }
        hideAdd={value.remove}
        groups={[
          {
            name: "Nozzles",
            columns: [
              { title: "Size", unit: "1/32 in", input: "size", required: true },
              { title: "Count", input: "count", required: true },
            ],
          },
          {
            name: "Calculated",
            columns: [
              {
                title: "Diameter",
                unit: "in",
                render: (r) => {
                  const n = numeric(r.size);
                  return n && n > 0 ? fmt(n / 32) : "—";
                },
              },
              {
                title: "Group area",
                unit: "in²",
                render: (r) => fmt(area([r])),
              },
            ],
          },
        ]}
        footer={
          !value.remove && (
            <span>
              {known === null
                ? "Calculated TFA"
                : "Known TFA overrides nozzle area"}{" "}
              ·{" "}
              <strong className="text-emerald-900">
                {editor.errors.has("bit.known_tfa_in2") ? "—" : (total ?? "—")}{" "}
                in²
              </strong>
            </span>
          )
        }
      />
    </>
  );
}
export function BitNozzles({ wellId, grid }: AssemblyScope) {
  const { report } = useReport();
  const scope = { well_id: wellId, snapshot_id: report?.id };
  const query = useQuery(bits.query(scope));
  const bit = query.data?.bit;
  const diameter = assemblyBitDiameter(grid.rows);
  const tfa = bit
    ? calculateBitHydraulics({
        knownTfaIn2: bit.known_tfa_in2,
        flowGpm: null,
        mudWeightPpg: null,
        nozzles: bit.nozzles,
      }).tfaIn2
    : null;

  return (
    <section className={card}>
      <header className={heading}>
        <h2 className="flex items-center gap-2 font-semibold">
          <Aperture className="size-4 text-emerald-800" />
          Bit &amp; nozzles
        </h2>
        {query.data && (diameter !== null || bit) && (
          <Dialog>
            <DialogTrigger render={<Button size="sm" variant="outline" />}>
              Edit nozzles
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
              <DialogTitle>Bit &amp; nozzles</DialogTitle>
              <DialogDescription>
                Group nozzles by size or enter a known total flow area.
              </DialogDescription>
              {diameter === null && (
                <p className="text-sm text-muted-foreground">
                  Save a single Drill Bit row in Assembly before saving nozzle
                  settings.
                </p>
              )}
              <BitEditor scope={scope} bit={bit ?? null} diameter={diameter} />
            </DialogContent>
          </Dialog>
        )}
      </header>
      <div className="space-y-2 border-t px-4 py-3 text-sm">
        {query.isError ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            role="alert"
          >
            <p>Could not load nozzle settings.</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void query.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : query.isPending ? (
          <p className="text-muted-foreground">Loading nozzle settings…</p>
        ) : (
          <>
            {diameter === null ? (
              <p className="text-muted-foreground">
                Save a single Drill Bit row with its OD to set the bit diameter.
              </p>
            ) : (
              <p className="font-medium tabular-nums">
                {fmt(diameter)} in{bit?.bit_type && ` · ${bit.bit_type}`}
              </p>
            )}
            {bit ? (
              <>
                {!!bit.nozzles.length && (
                  <p className="wrap-anywhere text-muted-foreground tabular-nums">
                    {bit.nozzles
                      .map(({ count, size }) => `${count} × ${size}/32″`)
                      .join(" + ")}
                  </p>
                )}
                <p className="tabular-nums">
                  {bit.known_tfa_in2 == null ? "TFA" : "Known TFA"}{" "}
                  <strong>{fmt(tfa)} in²</strong>
                </p>
              </>
            ) : (
              diameter !== null && (
                <p className="text-muted-foreground">
                  Add nozzle groups or enter a known TFA.
                </p>
              )
            )}
          </>
        )}
      </div>
    </section>
  );
}
