"use client";
import { calculatePits } from "@daily-drilling-report/calc";
import {
  type MudResponse,
  type PitResponse,
  pitGridSchema,
  pitStatusSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { label } from "@/app/wellbore/_lib/grid";
import { numeric } from "@/app/wellbore/_lib/model";
import { GridSelect } from "@/components/grid-select";
import { RecordGrid } from "@/components/records/grid";
import { Routing } from "@/components/records/routing";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { muds, pits, type Scope } from "@/lib/records";

const PIT_STATUS = pitStatusSchema.options;
type Row = {
  key: string;
  id?: string;
  name: string;
  capacity: string;
  status: (typeof PIT_STATUS)[number] | "";
  mud: string;
  volume: string;
  weight: string;
  route: boolean | null;
};
function create(source?: Row): Row {
  return {
    name: "",
    capacity: "",
    status: "",
    mud: "",
    volume: "",
    weight: "",
    route: null,
    ...source,
    key: crypto.randomUUID(),
    id: undefined,
  };
}
function payload(row: Row) {
  return {
    id: row.id,
    name: row.name,
    capacity: numeric(row.capacity),
    reading: row.status
      ? {
          status: row.status,
          mud_id: row.mud || null,
          volume: numeric(row.volume),
          mud_weight: numeric(row.weight),
          is_onloop: row.status === "active" ? row.route : false,
        }
      : null,
  };
}
function PitTable({
  scope,
  data,
  fluids,
  readings,
}: {
  scope: Scope;
  data: PitResponse;
  fluids: MudResponse;
  readings: boolean;
}) {
  const initial: Row[] = data.rows.map((r) => ({
    key: r.id,
    id: r.id,
    name: r.name,
    capacity: String(r.capacity ?? ""),
    status: r.reading?.status ?? "",
    mud: r.reading?.mud_id ?? "",
    volume: String(r.reading?.volume ?? ""),
    weight: String(r.reading?.mud_weight ?? ""),
    route: r.reading?.is_onloop ?? null,
  }));
  const editor = useRecordEditor(scope, pits, initial, data.versions, (rows) =>
    pitGridSchema.safeParse(
      {
        ...scope,
        versions: data.versions,
        rows: rows.map(payload),
      },
      { reportInput: true },
    ),
  );
  const rows = editor.value;
  const context = { ...scope, snapshot_id: scope.snapshot_id ?? null };
  const result = calculatePits({
    ...context,
    complete: true,
    densityUnit: "pcf",
    masters: rows.map((r, i) => ({
      well_id: scope.well_id,
      id: r.key,
      sort_order: i + 1,
      capacity: numeric(r.capacity),
    })),
    readings: rows.flatMap((r) => {
      const reading = payload(r).reading;
      return reading ? [{ ...context, pit_id: r.key, ...reading }] : [];
    }),
  });
  const labels = new Map(
    fluids.rows.map((r, i) => [
      r.id,
      `${i + 1} · ${r.mud_type ?? "Untyped mud"}`,
    ]),
  );
  const patch = (row: Row, change: Partial<Row>) =>
    editor.change(rows.map((r) => (r === row ? { ...r, ...change } : r)));
  return (
    <>
      <Summary
        items={
          readings
            ? [
                ["Active", fmt(result.activeBbl), "bbl"],
                ["Reserved", fmt(result.reserveBbl), "bbl"],
                ["Other fluids", fmt(result.otherBbl), "bbl"],
                ["On loop", fmt(result.onLoopBbl), "bbl"],
              ]
            : [
                ["Capacity", fmt(result.capacityBbl), "bbl"],
                ["Occupied", fmt(result.occupiedBbl), "bbl"],
                ["Free capacity", fmt(result.freeBbl), "bbl"],
                ["On loop", fmt(result.onLoopBbl), "bbl"],
              ]
        }
      />
      <RecordGrid<Row>
        title={readings ? "Pit readings" : "Surface pits"}
        item="pit"
        editor={editor}
        rows={rows}
        change={editor.change}
        create={create}
        groups={[
          {
            name: "Pit",
            columns: [
              {
                title: "Name",
                input: "name",
                required: true,
                text: true,
                width: 165,
              },
              { title: "Capacity", input: "capacity", unit: "bbl", width: 102 },
            ],
          },
          {
            name: "Reading · optional",
            columns: [
              {
                title: "Status",
                field: "reading.status",
                width: 145,
                render: (row, _, name) => (
                  <GridSelect
                    name={name}
                    value={row.status}
                    options={["", ...PIT_STATUS] as const}
                    label={(s) => (s ? label(s) : "No reading")}
                    onChange={(status) =>
                      patch(row, {
                        status,
                        route: status === "active" ? null : false,
                        mud: status && status !== "not mud" ? row.mud : "",
                        ...(!status && { weight: "", volume: "" }),
                      })
                    }
                  />
                ),
              },
              {
                title: "Mud",
                required: rows.some(
                  (r) =>
                    r.status !== "" &&
                    r.status !== "not mud" &&
                    Number(r.volume) > 0,
                ),
                field: "reading.mud_id",
                width: 190,
                render: (row, _, name) =>
                  row.status && row.status !== "not mud" ? (
                    <GridSelect
                      name={name}
                      value={row.mud}
                      options={["", ...labels.keys()]}
                      label={(id) =>
                        id ? (labels.get(id) ?? "Unavailable mud") : "None"
                      }
                      onChange={(mud) => patch(row, { mud })}
                    />
                  ) : (
                    "—"
                  ),
              },
              ...(["volume", "weight"] as const).map((input) => ({
                title: input === "volume" ? "Volume" : "Mud weight",
                unit: input === "volume" ? "bbl" : "pcf",
                input,
                width: 100,
                field:
                  input === "volume" ? "reading.volume" : "reading.mud_weight",
                disabled: (row: Row) => !row.status,
              })),
              {
                title: "Routing",
                width: 150,
                field: "reading.is_onloop",
                render: (row, _, name) =>
                  row.status === "active" ? (
                    <Routing
                      name={name}
                      value={row.route}
                      change={(route) => patch(row, { route })}
                    />
                  ) : row.status ? (
                    "Disconnected"
                  ) : (
                    "—"
                  ),
              },
            ],
          },
          {
            name: "Calculated",
            columns: [
              {
                title: "Fill",
                unit: "%",
                render: (_, i) => {
                  const v = result.pits[i]?.fillPercent;
                  return v == null ? (
                    "—"
                  ) : (
                    <div className="px-3">
                      {fmt(v)}
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${v}%` }}
                        />
                      </div>
                    </div>
                  );
                },
              },
              {
                title: readings ? "Mass" : "Free",
                unit: readings ? "t" : "bbl",
                width: 96,
                render: (_, i) =>
                  fmt(
                    readings
                      ? result.pits[i]?.massTonnes
                      : result.pits[i]?.freeBbl,
                  ),
              },
            ],
          },
        ]}
        footer={
          <Link
            href="/inventory"
            className="font-medium text-emerald-800 hover:underline"
          >
            View inventory →
          </Link>
        }
      />
      <p className="text-xs text-muted-foreground">
        Choose a status to enter a reading. Select a{" "}
        <Link href="/mud" className="text-emerald-800 underline">
          mud
        </Link>{" "}
        for active or reserved pits with positive volume. Only active pits can
        be connected.
      </p>
    </>
  );
}

function PitData({ scope, readings }: { scope: Scope; readings: boolean }) {
  const query = useQuery(pits.query(scope));
  const fluids = useQuery(muds.query(scope));
  if (!query.data) return <Loading query={query} />;
  if (!fluids.data) return <Loading query={fluids} />;
  return (
    <PitTable
      scope={scope}
      data={query.data}
      fluids={fluids.data}
      readings={readings}
    />
  );
}
export function PitWorkspace({ readings = false }: { readings?: boolean }) {
  return (
    <Workspace
      title={readings ? "Pit readings" : "Pits"}
      description={
        readings
          ? "Record fluid volumes, mud weights and loop connections."
          : "Manage surface storage, capacity and optional readings."
      }
    >
      {(scope) => <PitData scope={scope} readings={readings} />}
    </Workspace>
  );
}
