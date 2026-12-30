import { calculatePits } from "@daily-drilling-report/calc";
import {
  type MudResponse,
  type PitResponse,
  pitStatusSchema,
} from "@daily-drilling-report/validations";
import { numeric } from "@/app/wellbore/_lib/model";
import { normalizeReading } from "@/lib/measurements";
import type { Scope } from "@/lib/records";

export const PIT_STATUS = pitStatusSchema.options;
export type Row = {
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
export const statusLabels = {
  "": "No reading",
  active: "Active",
  reserved: "Reserved",
  "not mud": "Other fluid",
} satisfies Record<Row["status"], string>;

export function create(source?: Row): Row {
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
export function payload(row: Row) {
  return {
    id: row.id,
    name: row.name,
    capacity: numberValue(row.capacity),
    reading: row.status
      ? {
          status: row.status,
          mud_id: row.mud || null,
          volume: numberValue(row.volume),
          mud_weight: numberValue(row.weight),
          is_onloop: row.status === "active" ? row.route : false,
        }
      : null,
  };
}
export function toRows(data: PitResponse): Row[] {
  return data.rows.map((r) => ({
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
}
function numberValue(value: string) {
  return numeric(normalizeReading(value));
}

export function requiresMud(row: Row) {
  return (
    !!row.status &&
    row.status !== "not mud" &&
    (numberValue(row.volume) ?? 0) > 0
  );
}

export function changeStatus(row: Row, status: Row["status"]): Partial<Row> {
  return {
    status,
    route: status === "active" ? null : false,
    mud: status && status !== "not mud" ? row.mud : "",
    ...(!status && { weight: "", volume: "" }),
  };
}

export function mudLabels(fluids: MudResponse) {
  return new Map(
    fluids.rows.map((r, i) => [
      r.id,
      `${i + 1} · ${r.mud_type ?? "Untyped mud"}`,
    ]),
  );
}

export function inventory(scope: Scope, rows: Row[], mudIds: string[]) {
  const context = { ...scope, snapshot_id: scope.snapshot_id ?? null };
  return calculatePits({
    ...context,
    complete: true,
    mudIds,
    densityUnit: "pcf",
    masters: rows.map((r, i) => ({
      well_id: scope.well_id,
      id: r.key,
      sort_order: i + 1,
      capacity: numberValue(r.capacity),
    })),
    readings: rows.flatMap((r) => {
      const reading = payload(r).reading;
      return reading ? [{ ...context, pit_id: r.key, ...reading }] : [];
    }),
  });
}
