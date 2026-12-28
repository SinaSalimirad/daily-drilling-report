import { MUD_TYPE } from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement } from "./measurements";

export const mudTypeSchema = z.enum(MUD_TYPE);

export const createMudSchema = z.strictObject({
  well_id: z.uuid(),
  mud_type: mudTypeSchema.nullish(),
});

export type CreateMud = z.infer<typeof createMudSchema>;

const temperature = z.number().gt(-1000).lt(1000).multipleOf(0.01);
const reading = z.number().nonnegative().lt(1000).multipleOf(0.01);
const largeReading = z.number().nonnegative().lt(100_000).multipleOf(0.01);
const integerReading = z.int32().nonnegative();

export const createMudPropertySchema = z.strictObject({
  well_id: z.uuid(),
  mud_id: z.uuid(),
  snapshot_id: z.uuid().nullish(),
  sort_order: z.int32().positive(),

  selected_for_hydraulics: z.boolean().default(false),
  depth: largeReading.nullish(),
  flowline_temp: temperature.nullish(),
  mud_weight: measurement.nullish(),
  funnel_vis: integerReading.nullish(),

  rpm_600: reading.nullish(),
  rpm_300: reading.nullish(),
  rpm_100: reading.nullish(),
  rpm_6: reading.nullish(),
  rpm_3: reading.nullish(),
  gel_10_sec: reading.nullish(),
  gel_10_min: reading.nullish(),

  hthp_fl: largeReading.nullish(),
  chlorides: integerReading.nullish(),
  total_hardness: integerReading.nullish(),
  electrical_stability: integerReading.nullish(),
  pom: z.number().nonnegative().lt(1000).multipleOf(0.001).nullish(),
});

export type CreateMudProperty = z.infer<typeof createMudPropertySchema>;

export const mudQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
});

// The owner and order are derived from the enclosing mud and array positions.
const sampleFields = createMudPropertySchema.omit({
  well_id: true,
  mud_id: true,
  snapshot_id: true,
  sort_order: true,
});
export const mudSampleResponseSchema = sampleFields
  .extend({ id: z.uuid() })
  .strip();
const rowFields = createMudSchema.omit({ well_id: true });
const versions = z.record(z.uuid(), z.uuid());
const sampleInput = sampleFields.extend({ id: z.uuid().optional() });
const mudInput = rowFields.extend({
  id: z.uuid().optional(),
  samples: sampleInput.array(),
});

export function singleHydraulicsSample(
  samples: readonly { selected_for_hydraulics: boolean }[],
) {
  return samples.filter((sample) => sample.selected_for_hydraulics).length <= 1;
}

export const mudGridSchema = mudQuerySchema
  .extend({
    versions,
    rows: mudInput.array(),
  })
  .refine(
    ({ rows }) => singleHydraulicsSample(rows.flatMap((row) => row.samples)),
    {
      path: ["rows"],
      message: "Select at most one hydraulics sample across all muds.",
    },
  )
  .refine(
    ({ rows, versions }) => {
      const ids = rows.flatMap((row) => (row.id ? [row.id] : []));
      return (
        new Set(ids).size === ids.length &&
        ids.every((id) => Object.hasOwn(versions, id))
      );
    },
    {
      path: ["rows"],
      message: "Mud IDs must be unique and belong to the loaded grid.",
    },
  )
  .refine(
    ({ rows }) => {
      const ids = rows.flatMap((row) =>
        row.samples.flatMap((sample) => (sample.id ? [sample.id] : [])),
      );
      return new Set(ids).size === ids.length;
    },
    { path: ["rows"], message: "Duplicate sample ID." },
  );

export const mudResponseSchema = mudQuerySchema.extend({
  versions,
  rows: rowFields
    .extend({
      id: z.uuid(),
      samples: mudSampleResponseSchema.array(),
    })
    .array(),
});
export type MudGrid = z.infer<typeof mudGridSchema>;
export type MudQuery = z.infer<typeof mudQuerySchema>;
export type MudResponse = z.infer<typeof mudResponseSchema>;
