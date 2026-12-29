"use client";
import { calculatePumps } from "@daily-drilling-report/calc";
import {
  type PumpResponse,
  pumpGridSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { numeric } from "@/app/wellbore/_lib/model";
import { RecordGrid } from "@/components/records/grid";
import { Results } from "@/components/records/results";
import { Routing } from "@/components/records/routing";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { pumps, type Scope } from "@/lib/records";

function create(source?: Row): Row {
  return {
    model: "",
    stroke: "",
    route: null,
    liner: "",
    efficiency: "",
    speed: "",
    ...source,
    id: undefined,
    key: crypto.randomUUID(),
  };
}
type Row = {
  key: string;
  id?: string;
  model: string;
  stroke: string;
  route: boolean | null;
  liner: string;
  efficiency: string;
  speed: string;
};
function payload(row: Row) {
  return {
    id: row.id,
    model: row.model.trim() || null,
    stroke_length: numeric(row.stroke),
    routed: row.route,
    reading: [row.liner, row.efficiency, row.speed].some((s) => s.trim())
      ? {
          liner_diameter: numeric(row.liner),
          efficiency_percent: numeric(row.efficiency),
          spm: numeric(row.speed),
        }
      : null,
  };
}
function PumpTable({
  scope,
  data,
  readings,
}: {
  scope: Scope;
  data: PumpResponse;
  readings: boolean;
}) {
  const initial: Row[] = data.rows.map((r) => ({
    key: r.id,
    id: r.id,
    model: r.model ?? "",
    stroke: String(r.stroke_length),
    route: r.routed ?? null,
    liner: String(r.reading?.liner_diameter ?? ""),
    efficiency: String(r.reading?.efficiency_percent ?? ""),
    speed: String(r.reading?.spm ?? ""),
  }));
  const editor = useRecordEditor(scope, pumps, initial, data.versions, (rows) =>
    pumpGridSchema.safeParse(
      {
        ...scope,
        versions: data.versions,
        rows: rows.map(payload),
      },
      { reportInput: true },
    ),
  );
  const rows = editor.value;
  const hasReadings = rows.some((row) => payload(row).reading !== null);
  const context = { ...scope, snapshot_id: scope.snapshot_id ?? null };
  const result = calculatePumps({
    ...context,
    complete: true,
    strokeUnit: "in",
    linerUnit: "in",
    masters: rows.map((r, i) => ({
      well_id: scope.well_id,
      id: r.key,
      sort_order: i + 1,
      stroke_length: numeric(r.stroke),
    })),
    readings: rows.flatMap((r) => {
      const reading = payload(r).reading;
      return reading ? [{ ...context, pump_id: r.key, ...reading }] : [];
    }),
    routes: Object.fromEntries(rows.map((r) => [r.key, r.route])),
  });
  return (
    <>
      <Summary
        items={[
          ["Connected pumps", fmt(result.connectedCount)],
          ["Running pumps", fmt(result.runningCount)],
          ["Loop flow", fmt(result.loopGpm), "gpm"],
          ["Loop output", fmt(result.loopBblMin), "bbl/min"],
        ]}
      />
      <RecordGrid<Row>
        title={readings ? "Pump readings" : "Triplex pumps"}
        item="pump"
        editor={editor}
        rows={rows}
        change={editor.change}
        create={create}
        groups={[
          {
            name: "Pump",
            columns: [
              { title: "Model", input: "model", text: true, width: 182 },
              {
                title: "Stroke length",
                input: "stroke",
                field: "stroke_length",
                unit: "in",
                required: true,
              },
              {
                title: "Routing",
                width: 155,
                render: (row, _, name) => (
                  <Routing
                    name={name}
                    value={row.route}
                    change={(route) =>
                      editor.change(
                        rows.map((r) => (r === row ? { ...row, route } : r)),
                      )
                    }
                  />
                ),
              },
            ],
          },
          {
            name: "Reading · optional",
            columns: [
              {
                title: "Liner diameter",
                unit: "in",
                input: "liner",
                field: "reading.liner_diameter",
                required: hasReadings,
                width: 130,
              },
              {
                title: "Efficiency",
                unit: "%",
                input: "efficiency",
                field: "reading.efficiency_percent",
                required: hasReadings,
              },
              {
                title: "Speed",
                unit: "spm",
                input: "speed",
                field: "reading.spm",
                width: 95,
              },
            ],
          },
          {
            name: "Calculated",
            columns: [
              {
                title: "Output",
                unit: "gal/stk",
                render: (_, i) => fmt(result.pumps[i]?.galPerStroke),
              },
              {
                title: "Flow",
                unit: "gpm",
                render: (_, i) => fmt(result.pumps[i]?.gpm),
              },
            ],
          },
        ]}
        footer={
          <Link
            className="font-medium text-emerald-800 hover:underline"
            href={readings ? "/pumps" : "/pump-readings"}
          >
            {readings ? "Pump setup" : "View pump readings"} →
          </Link>
        }
      />
      <p className="text-xs text-muted-foreground">
        Leave all reading fields blank to store a pump without a reading. Liner
        and efficiency are required together. Zero speed means stopped.
      </p>
      {readings && !!rows.length && (
        <Results
          title="Pump output"
          link={["/circulation", "View circulation"]}
          columns={[
            ["Pump"],
            ["Theoretical", "gal/stk"],
            ["Delivered", "gal/stk"],
            ["Output", "bbl/min"],
            ["Loop contribution", "gpm"],
            ["Loop share", "%"],
          ]}
          rows={result.pumps.map((p, i) => ({
            id: p.id,
            cells: [
              `${i + 1} · ${rows[i].model || "Pump"}`,
              p.theoreticalGalPerStroke,
              p.galPerStroke,
              p.bblMin,
              p.contributionGpm,
              p.sharePercent === null ? null : (
                <div key={p.id} className="flex items-center justify-end gap-3">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${p.sharePercent}%` }}
                    />
                  </div>
                  <span className="min-w-12">{fmt(p.sharePercent)}</span>
                </div>
              ),
            ],
          }))}
          empty="Add a pump to review output."
        />
      )}
    </>
  );
}

function PumpData({ scope, readings }: { scope: Scope; readings: boolean }) {
  const query = useQuery(pumps.query(scope));
  return query.data ? (
    <PumpTable scope={scope} data={query.data} readings={readings} />
  ) : (
    <Loading query={query} />
  );
}
export function PumpWorkspace({ readings = false }: { readings?: boolean }) {
  return (
    <Workspace
      title={readings ? "Pump readings" : "Pumps"}
      description={
        readings
          ? "Review individual outputs and each pump’s contribution to the loop."
          : "Configure triplex pumps, routing and optional readings."
      }
    >
      {(scope) => <PumpData scope={scope} readings={readings} />}
    </Workspace>
  );
}
