import { MAX_PUMP_EFFICIENCY_PERCENT } from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement } from "./measurements";

export const createPumpSchema = z.strictObject({
  well_id: z.uuid(),
  sort_order: z.int32().positive(),
  model: z.string().trim().max(128).nullish(),
  // Stroke length and liner diameter are stored in inches.
  stroke_length: measurement.positive(),
  routed: z.boolean().nullish(),
});

export type CreatePump = z.infer<typeof createPumpSchema>;

export const createPumpReadingSchema = z.strictObject({
  well_id: z.uuid(),
  pump_id: z.uuid(),
  snapshot_id: z.uuid().nullish(),
  efficiency_percent: z
    .number()
    .positive()
    .max(MAX_PUMP_EFFICIENCY_PERCENT)
    .multipleOf(0.01),
  liner_diameter: measurement.positive(),
  spm: z.int32().nonnegative().nullish(),
});

export type CreatePumpReading = z.infer<typeof createPumpReadingSchema>;

export const pumpQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
});

const reading = createPumpReadingSchema.omit({
  well_id: true,
  snapshot_id: true,
  pump_id: true,
});
const pumpFields = createPumpSchema.omit({ well_id: true, sort_order: true });
const pumpRow = pumpFields.extend({
  id: z.uuid().optional(),
  reading: reading.nullable(),
});

// The full list is saved at once. Omitted existing rows are removed.
export const pumpGridSchema = pumpQuerySchema
  .extend({
    versions: z.record(z.uuid(), z.uuid()),
    rows: pumpRow.array(),
  })
  .refine(
    ({ versions, rows }) => {
      const ids = rows.flatMap((row) => (row.id ? [row.id] : []));
      return (
        new Set(ids).size === ids.length &&
        ids.every((id) => Object.hasOwn(versions, id))
      );
    },
    {
      path: ["rows"],
      message: "Pump IDs must be unique and belong to the loaded grid.",
    },
  );

export const pumpResponseSchema = pumpQuerySchema.extend({
  versions: z.record(z.uuid(), z.uuid()),
  rows: pumpRow.extend({ id: z.uuid() }).array(),
});
export type PumpQuery = z.infer<typeof pumpQuerySchema>;
export type PumpGrid = z.infer<typeof pumpGridSchema>;
export type PumpResponse = z.infer<typeof pumpResponseSchema>;
