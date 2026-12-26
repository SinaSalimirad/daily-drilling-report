import { z } from "zod";

export const wellParamsSchema = z.strictObject({ id: z.uuid() });

export const createWellSchema = z.strictObject({
  name: z.string().trim().min(1).max(128),
});

export const updateWellSchema = createWellSchema.pick({ name: true });

export type CreateWell = z.infer<typeof createWellSchema>;
export type UpdateWell = z.infer<typeof updateWellSchema>;
