import { MAX_PUMP_EFFICIENCY_PERCENT } from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement } from "./measurements";

export const createPumpSchema = z.strictObject({
  well_id: z.uuid(),
  sort_order: z.int32().positive(),
  model: z.string().trim().max(128).nullish(),
  stroke_length: measurement.positive(),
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
