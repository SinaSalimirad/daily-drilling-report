import { PIT_STATUS } from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement, volumeMeasurement } from "./measurements";

export const pitStatusSchema = z.enum(PIT_STATUS);

export const createPitSchema = z.strictObject({
  well_id: z.uuid(),
  sort_order: z.int32().positive(),
  name: z.string().trim().min(1).max(128).default("untitled"),
  capacity: volumeMeasurement.nullish(),
});

export type CreatePit = z.infer<typeof createPitSchema>;

export const createPitReadingSchema = z.strictObject({
  well_id: z.uuid(),
  pit_id: z.uuid(),
  mud_id: z.uuid().nullish(),
  snapshot_id: z.uuid().nullish(),
  volume: volumeMeasurement.nullish(),
  mud_weight: measurement.nullish(),
  status: pitStatusSchema,
  is_onloop: z.boolean().default(false),
});

export type CreatePitReading = z.infer<typeof createPitReadingSchema>;
