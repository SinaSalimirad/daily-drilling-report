import { z } from "zod";
import { measurement } from "./measurements";

// Zero represents a known absence of loss. No observation is null.
const nonnegativeValue = z
  .number()
  .nonnegative()
  .lt(1_000_000)
  .multipleOf(0.0001)
  .nullable()
  .default(null);
const cuttingDimension = measurement.positive().nullable().default(null);

export const hydraulicsSettingsSchema = z.strictObject({
  rop_ft_hr: nonnegativeValue,
  motor_loss_psi: nonnegativeValue,
  downhole_tools_loss_psi: nonnegativeValue,
  surface_equipment_loss_psi: nonnegativeValue,
  cutting_diameter_in: cuttingDimension,
  cutting_thickness_in: cuttingDimension,
  cutting_specific_gravity: measurement.positive().nullable().default(null),
});

export const hydraulicsQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
});
export const snapshotHydraulicsSchema = z.strictObject({
  revision: z.uuid(),
  settings: hydraulicsSettingsSchema,
});
export const saveHydraulicsSchema = hydraulicsQuerySchema.extend({
  revision: z.uuid().nullable(),
  settings: hydraulicsSettingsSchema,
});
export const deleteHydraulicsSchema = hydraulicsQuerySchema.extend({
  revision: z.uuid(),
});
export const hydraulicsResponseSchema = z.strictObject({
  hydraulics: snapshotHydraulicsSchema.nullable(),
});

export type HydraulicsQuery = z.infer<typeof hydraulicsQuerySchema>;
export type SaveHydraulics = z.infer<typeof saveHydraulicsSchema>;
export type DeleteHydraulics = z.infer<typeof deleteHydraulicsSchema>;
