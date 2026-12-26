import { z } from "zod";

export const createSnapshotSchema = z.object({
  date: z.iso.date(),
  well_id: z.uuid(),
  report_no: z.int32(),
});

export type CreateSnapshot = z.infer<typeof createSnapshotSchema>;
