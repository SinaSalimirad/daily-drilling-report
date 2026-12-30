import {
  type MudResponse,
  mudTypeSchema,
} from "@daily-drilling-report/validations";
import { numeric } from "@/app/wellbore/_lib/model";
import { normalizeReading } from "@/lib/measurements";

export const types = mudTypeSchema.options;
export const measurements = {
  basic: [
    ["depth", "Depth", "m"],
    ["flowline_temp", "Flowline temp", "°F"],
    ["mud_weight", "Mud weight", "pcf"],
    ["funnel_vis", "Funnel viscosity", "s/qt"],
  ],
  dial: [
    ["rpm_600", "600 rpm", ""],
    ["rpm_300", "300 rpm", ""],
    ["rpm_100", "100 rpm", ""],
    ["rpm_6", "6 rpm", ""],
    ["rpm_3", "3 rpm", ""],
  ],
  gel: [
    ["gel_10_sec", "Gel 10 sec", "lb/100 ft²"],
    ["gel_10_min", "Gel 10 min", "lb/100 ft²"],
  ],
  chemistry: [
    ["hthp_fl", "HTHP FL", "mL/30 min"],
    ["chlorides", "Chlorides", "mg/L"],
    ["total_hardness", "Total hardness", "mg/L"],
    ["electrical_stability", "Electrical stability", "V"],
    ["pom", "POM", ""],
  ],
} as const;
const fields = Object.values(measurements).flat();
export type Field = (typeof fields)[number][0];
export type Sample = { key: string; id?: string; selected: boolean } & Partial<
  Record<Field, string>
>;
export type Mud = {
  key: string;
  id?: string;
  type: (typeof types)[number] | "";
  samples: Sample[];
};

export function toMuds(data: MudResponse): Mud[] {
  return data.rows.map((row) => ({
    key: row.id,
    id: row.id,
    type: row.mud_type ?? "",
    samples: row.samples.map((r) => ({
      key: r.id,
      id: r.id,
      selected: r.selected_for_hydraulics,
      ...Object.fromEntries(fields.map(([k]) => [k, String(r[k] ?? "")])),
    })),
  }));
}
export function createSample(source?: Sample): Sample {
  return {
    ...source,
    key: crypto.randomUUID(),
    id: undefined,
    selected: false,
  };
}
export function createMud(source?: Mud): Mud {
  return {
    key: crypto.randomUUID(),
    type: source?.type ?? "",
    samples: source?.samples.map(createSample) ?? [],
  };
}
export function sampleValues(row: Partial<Sample>) {
  return Object.fromEntries(
    fields.map(([k]) => {
      const text = normalizeReading(row[k] ?? "");
      const value =
        k === "flowline_temp" && text.startsWith("-") && text.length > 1
          ? -Number(numeric(text.slice(1)))
          : numeric(text);
      return [k, value] as const;
    }),
  );
}
export function payload(row: Mud) {
  return {
    id: row.id,
    mud_type: row.type || null,
    samples: row.samples.map((s) => ({
      id: s.id,
      selected_for_hydraulics: s.selected,
      ...sampleValues(s),
    })),
  };
}
