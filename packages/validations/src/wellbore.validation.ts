import { z } from "zod";
import { lengthMeasurement, measurement } from "./measurements";

export const wellboreSectionTypeSchema = z.enum([
  "conductor",
  "surface_casing",
  "intermediate_casing",
  "production_casing",
  "intermediate_liner",
  "production_liner",
  "open_hole",
]);

export const createPlannedWellboreSchema = z.object({
  section_size: measurement.nullish(),
  casing_size: measurement.nullish(),
  section_td: lengthMeasurement.nullish(),
});

export type CreatePlannedWellboreSchema = z.infer<
  typeof createPlannedWellboreSchema
>;

export const createWellboreSchema = z.object({
  well_id: z.uuid(),
  section_type: wellboreSectionTypeSchema,
  sort_order: z.int32(),
  bottom_md: lengthMeasurement.nullish(),
  inner_diameter: measurement.nullish(),
  outer_diameter: measurement.nullish(),
  linear_weight: measurement.nullish(),
  grade: z.string().trim().max(64).nullish(),
  planned_wellbore_id: z.uuid().nullish(),
  planned: createPlannedWellboreSchema.nullish(),
});

export type CreateWellboreSchema = z.infer<typeof createWellboreSchema>;
