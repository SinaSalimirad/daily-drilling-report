import { MUD_SYSTEM_TYPE, MUD_TYPE } from "@daily-drilling-report/constants";
import { z } from "zod";
import { volumeMeasurement } from "./measurements";
import { pitStatusSchema } from "./pit.validation";

export const mudSystemTypeSchema = z.enum(MUD_SYSTEM_TYPE);
export const mudTypeSchema = z.enum(MUD_TYPE);

export const createMudSchema = z.strictObject({
  well_id: z.uuid(),
  system_type: mudSystemTypeSchema.nullish(),
});

export const createMudAccountingSchema = z.strictObject({
  well_id: z.uuid(),
  volume: volumeMeasurement.nullish(),
  status: pitStatusSchema.nullish(),
  mud_type: mudTypeSchema.nullish(),
});

export type CreateMud = z.infer<typeof createMudSchema>;
export type CreateMudAccounting = z.infer<typeof createMudAccountingSchema>;
