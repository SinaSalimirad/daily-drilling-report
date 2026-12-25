import { z } from "zod";

export const wellboreSectionTypeSchema = z.enum([
  "conductor",
  "surface_casing",
  "intermediate_casing",
  "production_casing",
  "intermediate_liner",
  "production_liner",
  "open_hole",
]);

const measurement = z.number().nonnegative().lt(1000).multipleOf(0.0001);
const depth = z.number().nonnegative().lt(1_000_000).multipleOf(0.0001);

export const createPlannedWellboreSchema = z.object({
  section_size: measurement.nullish(),
  casing_size: measurement.nullish(),
  section_td: depth.nullish(),
});

export type CreatePlannedWellboreSchema = z.infer<
  typeof createPlannedWellboreSchema
>;

export const createWellboreSchema = z.object({
  well_id: z.uuid(),
  section_type: wellboreSectionTypeSchema,
  sort_order: z.int32().nullish(),
  bottom_md: depth.nullish(),
  inner_diameter: measurement.nullish(),
  outer_diameter: measurement.nullish(),
  linear_weight: measurement.nullish(),
  grade: z.string().trim().max(64).nullish(),
  planned_wellbore_id: z.uuid().nullish(),
  planned: createPlannedWellboreSchema.nullish(),
});

export type CreateWellboreSchema = z.infer<typeof createWellboreSchema>;
