"use client";
import { calculateRheology } from "@daily-drilling-report/calc";
import {
  type MudResponse,
  mudGridSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { card } from "@/components/equipment/geometry";
import { GridSelect } from "@/components/grid-select";
import { type Column, RecordGrid } from "@/components/records/grid";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { muds, type Scope } from "@/lib/records";
import {
  createMud,
  createSample,
  fields,
  type Mud,
  payload,
  type Sample,
  sampleValues,
  toMuds,
  types,
} from "../_lib/model";

function measurementColumns(start: number, end: number): Column<Sample>[] {
  return fields.slice(start, end).map(([input, title, unit]) => ({
    title,
    unit,
    input,
    width: title.length > 11 ? 140 : 96,
  }));
}
function MudTable({
  scope,
  data,
  properties,
}: {
  scope: Scope;
  data: MudResponse;
  properties: boolean;
}) {
  const editor = useRecordEditor(
    scope,
    muds,
    toMuds(data),
    data.versions,
    (rows) =>
      mudGridSchema.safeParse(
        {
          ...scope,
          versions: data.versions,
          rows: rows.map(payload),
        },
        { reportInput: true },
      ),
  );
  const [active, setActive] = useState("");
  const rows = editor.value;
  const selected = rows.find((r) => r.key === active) ?? rows[0];
  const index = rows.indexOf(selected);
  const samples = rows.flatMap((r) => r.samples);
  const chosen = samples.find((s) => s.selected);
  const owner = rows.find((r) => r.samples.some((s) => s.selected));
  const name = (m: Mud) =>
    `${rows.indexOf(m) + 1} · ${m.type || "Untyped mud"}`;
  const errorIndex = rows.findIndex((_, i) =>
    [...editor.errors.keys()].some((key) =>
      key.startsWith(`rows.${i}.samples.`),
    ),
  );
  function choose(key: string, on: boolean) {
    editor.change(
      rows.map((r) => ({
        ...r,
        samples: r.samples.map((s) => ({
          ...s,
          selected: on && s.key === key,
        })),
      })),
    );
  }
  function changeSamples(next: Sample[], field?: string) {
    editor.change(
      rows.map((r) => (r === selected ? { ...r, samples: next } : r)),
      field,
    );
  }
  const rheology = selected?.samples.map((s) => {
    const values = sampleValues(s);
    return calculateRheology({
      rpm_600: values.rpm_600,
      rpm_300: values.rpm_300,
    });
  });
  return (
    <>
      <Summary
        items={[
          ["Mud systems", rows.length],
          ["Samples", samples.length],
          ["Selected mud", owner ? name(owner) : "—"],
          ["Selected weight", chosen?.mud_weight || "—", "pcf"],
        ]}
      />
      {(!properties || !data.rows.length || !rows.length) && (
        <RecordGrid<Mud>
          title="Mud systems"
          item="mud"
          editor={editor}
          rows={rows}
          change={editor.change}
          create={createMud}
          groups={[
            {
              name: "Drilling fluid",
              columns: [
                {
                  title: "Mud type",
                  width: 240,
                  render: (row, _, title) => (
                    <GridSelect
                      name={title}
                      options={["", ...types] as const}
                      value={row.type}
                      label={(v) => v || "Untyped mud"}
                      onChange={(type) =>
                        editor.change(
                          rows.map((r) => (r === row ? { ...row, type } : r)),
                        )
                      }
                    />
                  ),
                },
                { title: "Samples", render: (r) => r.samples.length },
                {
                  title: "Selected sample",
                  width: 160,
                  render: (r) => {
                    const n = r.samples.findIndex((s) => s.selected);
                    return n < 0 ? "—" : `#${n + 1}`;
                  },
                },
                {
                  title: "Properties",
                  width: 150,
                  render: (r) => (
                    <Button
                      variant={r === selected ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setActive(r.key)}
                    >
                      View samples
                    </Button>
                  ),
                },
              ],
            },
          ]}
          footer="Deleting a mud also removes its samples when saved."
        />
      )}
      {selected && (
        <>
          <div className={card}>
            <div className="flex flex-wrap items-center gap-2 p-3">
              <span className="px-1 text-sm font-medium">Samples for</span>
              <div className="w-60 rounded-lg border">
                <GridSelect
                  name="Sample owner"
                  options={rows.map((r) => r.key)}
                  label={(id) =>
                    name(rows.find((r) => r.key === id) ?? selected)
                  }
                  value={selected.key}
                  onChange={setActive}
                />
              </div>
              {errorIndex >= 0 && errorIndex !== index && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setActive(rows[errorIndex].key)}
                >
                  Review errors in {name(rows[errorIndex])}
                </Button>
              )}
              <Link
                href={properties ? "/mud" : "/rheology"}
                className="ml-auto px-2 text-sm text-emerald-800 hover:underline"
              >
                {properties ? "Manage muds" : "View rheology"} →
              </Link>
            </div>
          </div>
          <RecordGrid<Sample>
            key={selected.key}
            title="Mud properties"
            item="sample"
            editor={editor}
            path={`rows.${index}.samples`}
            rows={selected.samples}
            change={changeSamples}
            create={createSample}
            groups={[
              {
                name: "Sample",
                columns: [
                  {
                    title: "Hydraulics",
                    width: 100,
                    render: (row, i) => (
                      <Checkbox
                        aria-label={`Use sample ${i + 1} for hydraulics`}
                        checked={row.selected}
                        onCheckedChange={(v) => choose(row.key, v)}
                      />
                    ),
                  },
                  ...measurementColumns(0, 4),
                ],
              },
              { name: "Dial readings", columns: measurementColumns(4, 9) },
              {
                name: "Calculated",
                columns: [
                  {
                    title: "PV",
                    unit: "cP",
                    render: (_, i) => fmt(rheology[i].pvCp),
                  },
                  {
                    title: "YP",
                    unit: "lb/100 ft²",
                    render: (_, i) => fmt(rheology[i].ypLbPer100Ft2),
                  },
                ],
              },
              { name: "Gel strength", columns: measurementColumns(9, 11) },
              {
                name: "Filtration & chemistry",
                columns: measurementColumns(11, 16),
              },
            ]}
            footer="One hydraulics sample per well. Save applies to all muds and samples."
          />
        </>
      )}
    </>
  );
}

function MudData({ scope, properties }: { scope: Scope; properties: boolean }) {
  const query = useQuery(muds.query(scope));
  return query.data ? (
    <MudTable scope={scope} data={query.data} properties={properties} />
  ) : (
    <Loading query={query} />
  );
}
export function MudWorkspace({ properties = false }: { properties?: boolean }) {
  return (
    <Workspace
      title={properties ? "Mud properties" : "Mud"}
      description={
        properties
          ? "Record test results and choose a single sample for hydraulic calculations."
          : "Manage drilling fluids and laboratory samples for this well."
      }
    >
      {(scope) => <MudData scope={scope} properties={properties} />}
    </Workspace>
  );
}
