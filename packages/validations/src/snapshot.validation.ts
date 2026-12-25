import { z } from "zod";

export const createSnapshotSchema = z.object({
  date: z.iso.date(),
});

export type CreateSnapshot = z.infer<typeof createSnapshotSchema>;
