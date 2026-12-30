"use client";
import { calculatePumps } from "@daily-drilling-report/calc";
import {
  type PumpResponse,
  pumpGridSchema,
} from "@daily-drilling-report/validations";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { numeric } from "@/app/wellbore/_lib/model";
import { card } from "@/components/equipment/geometry";
import { GridSelect } from "@/components/grid-select";
import { RecordGrid } from "@/components/records/grid";
import { Loading, Workspace } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { fmt } from "@/lib/equipment";
import { pumps, type Scope } from "@/lib/records";
import { cn } from "@/lib/utils";

function create(source?: Row): Row {
  return {
    model: "",
    stroke: "",
    active: false,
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
  active: boolean;
  liner: string;
  efficiency: string;
  speed: string;
};
function payload(row: Row) {
  return {
    id: row.id,
    model: row.model.trim() || null,
    stroke_length: numeric(row.stroke),
    routed: row.active,
    reading: [row.liner, row.efficiency, row.speed].some((s) => s.trim())
      ? {
          liner_diameter: numeric(row.liner),
          efficiency_percent: numeric(row.efficiency),
          spm: numeric(row.speed),
        }
      : null,
  };
}

type PumpResult = ReturnType<typeof calculatePumps>;

const pumpStatuses = ["Active", "Inactive"] as const;
const contributionColors = [
  "bg-emerald-700",
  "bg-teal-400",
  "bg-sky-600",
  "bg-indigo-400",
  "bg-violet-600",
];
const formatShare = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

function LoopSummary({ result }: { result: PumpResult }) {
  const counts = [
    ["Active pumps", result.connectedCount],
    ["Running pumps", result.runningCount],
  ] as const;
  return (
    <dl
      className={cn(card, "grid grid-cols-2 gap-px bg-border sm:grid-cols-3")}
    >
      <div className="col-span-2 bg-background p-4 sm:col-span-1">
        <dt className="text-sm font-medium">Loop flow</dt>
        <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
          {fmt(result.loopGpm)} <span className="text-sm font-medium">gpm</span>
        </dd>
        <dd className="mt-1 text-xs tabular-nums">
          {fmt(result.loopBblMin)} bbl/min
        </dd>
      </div>
      {counts.map(([label, count]) => (
        <div key={label} className="min-w-0 bg-background p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {fmt(count)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function LoopContribution({
  result,
  rows,
}: {
  result: PumpResult;
  rows: Row[];
}) {
  const contributors = result.pumps
    .flatMap(({ id, sharePercent }, index) =>
      sharePercent !== null && sharePercent > 0
        ? [
            {
              id,
              sharePercent,
              name: `${index + 1} · ${rows[index].model.trim() || "Pump"}`,
            },
          ]
        : [],
    )
    .map((pump, index) => ({
      ...pump,
      color: contributionColors[index % contributionColors.length],
    }));

  return (
    <section className={cn(card, "space-y-3 p-4")}>
      <h2 className="font-semibold">Loop contribution</h2>
      {contributors.length ? (
        <>
          <div
            aria-hidden="true"
            className="flex h-3 overflow-hidden rounded-full bg-zinc-100"
          >
            {contributors.map(({ id, sharePercent, color }) => (
              <span
                key={id}
                className={color}
                style={{ width: `${sharePercent}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {contributors.map(({ id, name, sharePercent, color }) => (
              <li key={id} className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 shrink-0 rounded-sm", color)}
                />
                <span className="min-w-0 break-words">{name}</span>
                <span className="shrink-0 font-medium tabular-nums">
                  {sharePercent < 0.05
                    ? "<0.1%"
                    : formatShare.format(sharePercent / 100)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {result.loopGpm === 0
            ? "No flow into the loop."
            : "Complete the readings for active pumps to see each pump’s share."}
        </p>
      )}
    </section>
  );
}

function PumpTable({ scope, data }: { scope: Scope; data: PumpResponse }) {
  const initial: Row[] = data.rows.map((r) => ({
    key: r.id,
    id: r.id,
    model: r.model ?? "",
    stroke: String(r.stroke_length),
    active: r.routed === true,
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
    routes: Object.fromEntries(rows.map((r) => [r.key, r.active])),
  });
  return (
    <>
      <LoopSummary result={result} />
      <RecordGrid<Row>
        title="Triplex pumps"
        item="pump"
        editor={editor}
        rows={rows}
        change={editor.change}
        create={create}
        addInToolbar
        neutralGroupHeaders
        groups={[
          {
            name: "Pump setup",
            columns: [
              { title: "Model", input: "model", text: true, width: 145 },
              {
                title: "Stroke length",
                input: "stroke",
                field: "stroke_length",
                unit: "in",
                required: true,
                width: 100,
              },
              {
                title: "Status",
                width: 104,
                render: (row, _, name) => (
                  <GridSelect
                    name={name}
                    options={pumpStatuses}
                    label={(status) => status}
                    value={row.active ? "Active" : "Inactive"}
                    onChange={(status) =>
                      editor.change(
                        rows.map((r) =>
                          r === row
                            ? { ...row, active: status === "Active" }
                            : r,
                        ),
                      )
                    }
                  />
                ),
              },
            ],
          },
          {
            name: "Operating readings",
            columns: [
              {
                title: "Liner diameter",
                unit: "in",
                input: "liner",
                field: "reading.liner_diameter",
                width: 104,
              },
              {
                title: "Efficiency",
                unit: "%",
                input: "efficiency",
                field: "reading.efficiency_percent",
                width: 84,
              },
              {
                title: "Speed",
                unit: "spm",
                input: "speed",
                field: "reading.spm",
                width: 68,
              },
            ],
          },
          {
            name: "Output details",
            columns: [
              {
                title: "Theoretical",
                unit: "gal/stk",
                width: 86,
                render: (_, i) => fmt(result.pumps[i]?.theoreticalGalPerStroke),
              },
              {
                title: "Delivered",
                unit: "gal/stk",
                width: 82,
                render: (_, i) => fmt(result.pumps[i]?.galPerStroke),
              },
              {
                title: "Pump flow",
                unit: "gpm",
                width: 86,
                render: (_, i) => fmt(result.pumps[i]?.gpm),
              },
              {
                title: "Pump output",
                unit: "bbl/min",
                width: 94,
                render: (_, i) => fmt(result.pumps[i]?.bblMin),
              },
              {
                title: "Loop share",
                unit: "%",
                width: 82,
                render: (_, i) => fmt(result.pumps[i]?.sharePercent),
              },
            ],
          },
        ]}
      />
      <p className="text-xs text-muted-foreground">
        Leave all reading fields blank to store a pump without a reading. Liner
        and efficiency are required together. Zero speed means stopped.
      </p>
      {rows.length > 0 && <LoopContribution result={result} rows={rows} />}
    </>
  );
}

function PumpData({ scope }: { scope: Scope }) {
  const query = useQuery(pumps.query(scope));
  return query.data ? (
    <PumpTable scope={scope} data={query.data} />
  ) : (
    <Loading query={query} />
  );
}
export function PumpWorkspace() {
  return (
    <Workspace
      title="Pumps"
      description="Configure triplex pumps, enter operating readings and review flow into the circulation loop."
      action={
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/circulation" />}
        >
          View circulation
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      {(scope) => <PumpData scope={scope} />}
    </Workspace>
  );
}
