"use client";
import {
  type MudResponse,
  type PitResponse,
  pitGridSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { MudManagement } from "@/app/mud/_components/muds";
import { GridSelect } from "@/components/grid-select";
import { RecordGrid } from "@/components/records/grid";
import { Routing } from "@/components/records/routing";
import { Loading, Workspace } from "@/components/records/workspace";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { muds, pits, type Scope } from "@/lib/records";

import {
  changeStatus,
  create,
  inventory,
  mudLabels,
  PIT_STATUS,
  payload,
  type Row,
  requiresMud,
  statusLabels,
  toRows,
} from "../_lib/model";

function usePitEditor(scope: Scope, data: PitResponse, fluids: MudResponse) {
  const initial = toRows(data);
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
  const labels = mudLabels(fluids);
  const result = inventory(scope, rows, [...labels.keys()]);
  function patch(row: Row, changes: Partial<Row>, field?: string) {
    editor.change(
      rows.map((r) => (r === row ? { ...r, ...changes } : r)),
      field && row.key + field,
    );
  }
  return { ...editor, rows, labels, result, patch };
}
function PitTable({
  scope,
  data,
  fluids,
}: {
  scope: Scope;
  data: PitResponse;
  fluids: MudResponse;
}) {
  const editor = usePitEditor(scope, data, fluids);
  const { rows, labels, result, patch } = editor;
  return (
    <>
      <RecordGrid<Row>
        title="Surface pits"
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
                    label={(s) => statusLabels[s]}
                    onChange={(status) => patch(row, changeStatus(row, status))}
                  />
                ),
              },
              {
                title: "Mud",
                required: rows.some(requiresMud),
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
                title: "Free",
                unit: "bbl",
                width: 96,
                render: (_, i) => fmt(result.pits[i]?.freeBbl),
              },
              {
                title: "Mass",
                unit: "t",
                width: 96,
                render: (_, i) => fmt(result.pits[i]?.massTonnes),
              },
            ],
          },
        ]}
      />
      <p className="text-xs text-muted-foreground">
        Choose a status to enter a reading. Select a{" "}
        <Link href="#mud-management" className="text-emerald-800 underline">
          mud
        </Link>{" "}
        for active or reserved pits with positive volume. Only active pits can
        be connected.
      </p>
    </>
  );
}

function PitData({ scope }: { scope: Scope }) {
  const query = useQuery(pits.query(scope));
  const fluids = useQuery(muds.query(scope));
  if (!fluids.data) return <Loading query={fluids} />;
  return (
    <>
      {query.data ? (
        <PitTable scope={scope} data={query.data} fluids={fluids.data} />
      ) : (
        <Loading query={query} />
      )}
      <MudManagement scope={scope} data={fluids.data} />
    </>
  );
}

export function PitWorkspace() {
  return (
    <Workspace
      title="Pits"
      description="Manage surface pits, fluid readings, loop connections and mud systems."
    >
      {(scope) => <PitData scope={scope} />}
    </Workspace>
  );
}
