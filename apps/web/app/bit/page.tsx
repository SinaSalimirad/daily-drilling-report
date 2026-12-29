"use client";
import { calculateBitHydraulics } from "@daily-drilling-report/calc";
import {
  type BitResponse,
  deleteBitSchema,
  saveBitSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { numeric } from "@/app/wellbore/_lib/model";
import { card, heading } from "@/components/equipment/geometry";
import { RecordGrid } from "@/components/records/grid";
import { Loading, Workspace } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { bits, type Scope } from "@/lib/records";
import { cn } from "@/lib/utils";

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
  ["diameter_in", "Nominal diameter", "in", true],
  ["discharge_coefficient", "Discharge coefficient", "Cd", true],
  ["known_tfa_in2", "Known TFA", "in²", false],
] as const;
function BitEditor({ scope, bit }: { scope: Scope; bit: BitResponse["bit"] }) {
  const initial = {
    bit_type: bit?.bit_type ?? "",
    diameter_in: String(bit?.diameter_in ?? ""),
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
              diameter_in: numeric(v.diameter_in),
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
          <h2 className="font-semibold">Bit specifications</h2>
          {bit && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => change({ ...value, remove: !value.remove })}
            >
              <Trash2 />
              {value.remove ? "Restore bit" : "Remove bit"}
            </Button>
          )}
        </header>
        {value.remove ? (
          <p className="px-4 pb-4 text-sm text-destructive">
            Saving will delete this bit and all nozzle groups.
          </p>
        ) : (
          <div className="grid gap-4 px-4 pb-5 sm:grid-cols-2 lg:grid-cols-4">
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
        editor={editor}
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
function BitData({ scope }: { scope: Scope }) {
  const query = useQuery(bits.query(scope));
  return query.data ? (
    <BitEditor scope={scope} bit={query.data.bit} />
  ) : (
    <Loading query={query} />
  );
}
export default function BitPage() {
  return (
    <Workspace
      title="Bit & nozzles"
      description="Define the selected bit and group nozzles by size. Save both together."
    >
      {(scope) => <BitData scope={scope} />}
    </Workspace>
  );
}
