import { PIT_STATUS } from "@daily-drilling-report/constants";
import { z } from "zod";
import { volumeMeasurement } from "./measurements";

export const pitStatusSchema = z.enum(PIT_STATUS);

export const createPitSchema = z.strictObject({
  well_id: z.uuid(),
  sort_order: z.int32(),
  name: z.string().trim().min(1).max(128).default("untitled"),
  capacity: volumeMeasurement.nullish(),
  status: pitStatusSchema.nullish(),
});

export type CreatePit = z.infer<typeof createPitSchema>;
