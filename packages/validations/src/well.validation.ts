import { z } from "zod";

export const createWellSchema = z.object({
  name: z.string().trim().min(1).max(128),
});
export type CreateWell = z.infer<typeof createWellSchema>;
