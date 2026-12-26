import { MUD_TYPE } from "@daily-drilling-report/constants";
import { z } from "zod";

export const mudTypeSchema = z.enum(MUD_TYPE);

export const createMudSchema = z.strictObject({
  well_id: z.uuid(),
  mud_type: mudTypeSchema.nullish(),
});

export type CreateMud = z.infer<typeof createMudSchema>;
