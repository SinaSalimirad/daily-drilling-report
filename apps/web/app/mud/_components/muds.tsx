"use client";
import { calculateRheology } from "@daily-drilling-report/calc";
import type { MudResponse } from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import { ListChecks, Table2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { card } from "@/components/equipment/geometry";
import { GridSelect } from "@/components/grid-select";
import { type Column, RecordGrid } from "@/components/records/grid";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { fmt } from "@/lib/equipment";
import { muds, type Scope } from "@/lib/records";
import {
  createMud,
  createSample,
  type Mud,
  measurements,
  type Sample,
  sampleValues,
  types,
} from "../_lib/model";
import { type MudEditor, useMudEditor } from "../_lib/use-mud-editor";
import { MudForm } from "./mud-form";

function measurementColumns(
  group: keyof typeof measurements,
): Column<Sample>[] {
  return measurements[group].map(([input, title, unit]) => ({
    title,
    unit,
    input,
    width: title.length > 11 ? 140 : 96,
  }));
}
function MudTable({
  editor,
  properties,
}: {
  editor: MudEditor;
  properties: boolean;
}) {
  const {
    rows,
    owner,
    chosen,
    selected,
    index,
    select,
    choose,
    changeSamples,
  } = editor;
  const setActive = (key: string) =>
    select(rows.find((r) => r.key === key) ?? rows[0]);
  const samples = rows.flatMap((r) => r.samples);
  const name = (m: Mud) =>
    `${rows.indexOf(m) + 1} · ${m.type || "Untyped mud"}`;
  const errorIndex = rows.findIndex((_, i) =>
    [...editor.errors.keys()].some((key) =>
      key.startsWith(`rows.${i}.samples.`),
    ),
  );
  const rheology = selected?.samples.map((s) => {
    const values = sampleValues(s);
    return calculateRheology({
      rpm_600: values.rpm_600,
      rpm_300: values.rpm_300,
    });
  });
  return (
    <>
      {properties && (
        <Summary
          items={[
            ["Mud systems", rows.length],
            ["Samples", samples.length],
            ["Selected mud", owner ? name(owner) : "—"],
            ["Selected weight", chosen?.mud_weight || "—", "pcf"],
          ]}
        />
      )}
      {(!properties || !rows.some((r) => r.id)) && (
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
                href={properties ? "/pits#mud-management" : "/rheology"}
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
                        className="mx-auto"
                        aria-label={`Use sample ${i + 1} for hydraulics`}
                        checked={row.selected}
                        onCheckedChange={(v) => choose(row, v)}
                      />
                    ),
                  },
                  ...measurementColumns("basic"),
                ],
              },
              { name: "Dial readings", columns: measurementColumns("dial") },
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
              { name: "Gel strength", columns: measurementColumns("gel") },
              {
                name: "Filtration & chemistry",
                columns: measurementColumns("chemistry"),
              },
            ]}
            footer="One hydraulics sample per well. Save applies to all muds and samples."
          />
        </>
      )}
    </>
  );
}

type View = { properties: boolean; table: boolean };

export function MudManagement({
  scope,
  data,
}: {
  scope: Scope;
  data: MudResponse;
}) {
  const editor = useMudEditor(scope, data, false);
  return (
    <section
      id="mud-management"
      aria-labelledby="mud-management-title"
      className="space-y-5"
    >
      <h2 id="mud-management-title" className="text-xl font-semibold">
        Mud management
      </h2>
      <MudTable editor={editor} properties={false} />
    </section>
  );
}

function MudContent({
  scope,
  data,
  properties,
  table,
}: View & { scope: Scope; data: MudResponse }) {
  const editor = useMudEditor(scope, data, properties);
  return table ? (
    <MudTable editor={editor} properties={properties} />
  ) : (
    <MudForm editor={editor} />
  );
}

function MudData({ scope, ...view }: View & { scope: Scope }) {
  const query = useQuery(muds.query(scope));
  return query.data ? (
    <MudContent scope={scope} data={query.data} {...view} />
  ) : (
    <Loading query={query} />
  );
}

export function MudWorkspace({ properties = false }: { properties?: boolean }) {
  const [table, setTable] = useState(false);
  return (
    <Workspace
      title={properties ? "Mud properties" : "Mud systems"}
      description={
        properties
          ? "Record measurements and choose one sample for hydraulics."
          : "Choose a mud type and add samples for this well."
      }
      action={
        <Button variant="outline" onClick={() => setTable(!table)}>
          {table ? (
            <>
              <ListChecks /> Form view
            </>
          ) : (
            <>
              <Table2 /> Table view
            </>
          )}
        </Button>
      }
    >
      {(scope) => (
        <MudData scope={scope} properties={properties} table={table} />
      )}
    </Workspace>
  );
}
