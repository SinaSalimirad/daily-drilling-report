import { z } from "zod";
import { measurement } from "./measurements";

const group = z.strictObject({
  // Diameter in 32nds of an inch, matching calc's NozzleGroup.
  size: measurement.positive(),
  count: z.int32().positive(),
});

export const createNozzleSchema = group.extend({
  bit_id: z.uuid(),
  sort_order: z.int32().positive(),
});

const fields = z.strictObject({
  bit_type: z.string().trim().min(1).max(128).nullish(),
  diameter_in: measurement.positive(),
  discharge_coefficient: z
    .number()
    .positive()
    .lt(100)
    .multipleOf(0.000001)
    .default(0.95),
  known_tfa_in2: z
    .number()
    .positive()
    .lt(1_000_000)
    .multipleOf(0.00000001)
    .nullish(),
});

// Array order defines nozzle order. A known area takes precedence in calc.
export const bitSettingsSchema = fields
  .extend({
    nozzles: group.array().default([]),
  })
  .refine((row) => row.known_tfa_in2 != null || row.nozzles.length > 0, {
    path: ["nozzles"],
    message: "Supply a known flow area or at least one nozzle group.",
  });

export const createBitSchema = bitSettingsSchema.safeExtend({
  grid_id: z.uuid(),
});

export const bitQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
});
export const saveBitSchema = bitQuerySchema.extend({
  revision: z.uuid().nullable(),
  bit: bitSettingsSchema,
});
export const deleteBitSchema = bitQuerySchema.extend({ revision: z.uuid() });
export type BitQuery = z.infer<typeof bitQuerySchema>;
export type SaveBit = z.infer<typeof saveBitSchema>;
export type DeleteBit = z.infer<typeof deleteBitSchema>;

export const snapshotBitSchema = fields
  .extend({
    id: z.uuid(),
    revision: z.uuid().optional(),
    nozzles: group.extend({ id: z.uuid() }).array(),
  })
  .refine(
    ({ nozzles }) =>
      new Set(nozzles.map((row) => row.id)).size === nozzles.length,
    "Duplicate nozzle ID",
  );

export type CreateBit = z.infer<typeof createBitSchema>;
export type CreateNozzle = z.infer<typeof createNozzleSchema>;

export const bitResponseSchema = z.strictObject({
  bit: snapshotBitSchema.safeExtend({ revision: z.uuid() }).nullable(),
});
export type BitResponse = z.infer<typeof bitResponseSchema>;
