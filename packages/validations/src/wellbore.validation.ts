import { WELLBORE_SECTION_TYPE } from "@daily-drilling-report/constants";
import { z } from "zod";
import { lengthMeasurement, measurement } from "./measurements";

export const wellboreSectionTypeSchema = z.enum(WELLBORE_SECTION_TYPE);

export const createPlannedWellboreSchema = z.strictObject({
  section_size: measurement.nullish(),
  casing_size: measurement.nullish(),
  section_td: lengthMeasurement.nullish(),
});

export type CreatePlannedWellboreSchema = z.infer<
  typeof createPlannedWellboreSchema
>;

const wellboreFields = z.strictObject({
  well_id: z.uuid(),
  section_type: wellboreSectionTypeSchema,
  sort_order: z.int32().positive(),
  top_md: lengthMeasurement.nullish(),
  bottom_md: lengthMeasurement.nullish(),
  inner_diameter: measurement.nullish(),
  outer_diameter: measurement.nullish(),
  linear_weight: measurement.nullish(),
  grade: z.string().trim().max(64).nullish(),
  planned_wellbore_id: z.uuid().nullish(),
  planned: createPlannedWellboreSchema.nullish(),
});

export const wellboreParamsSchema = z.strictObject({ id: z.uuid() });
export const wellboreQuerySchema = wellboreFields.pick({ well_id: true });

function hasSinglePlanSource(input: {
  planned?: CreatePlannedWellboreSchema | null;
  planned_wellbore_id?: string | null;
}) {
  return input.planned == null || input.planned_wellbore_id == null;
}

const planMessage = "Supply either planned or planned_wellbore_id";

export const createWellboreSchema = wellboreFields.refine(
  hasSinglePlanSource,
  planMessage,
);

export const updateWellboreSchema = wellboreFields
  .omit({ well_id: true })
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Provide at least one field",
  )
  .refine(hasSinglePlanSource, planMessage)
  .refine(
    (value) => !value.planned || Object.keys(value.planned).length > 0,
    "Provide a planned field",
  );

export type UpdateWellbore = z.infer<typeof updateWellboreSchema>;
export type CreateWellboreSchema = z.infer<typeof createWellboreSchema>;

const recordFields = {
  id: z.uuid(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
};

export const wellboreResponseSchema = wellboreFields.required().extend({
  ...recordFields,
  // A report-local copy can still identify the same section across days.
  source_id: z.uuid().optional(),
  planned: createPlannedWellboreSchema
    .required()
    .extend(recordFields)
    .nullable(),
});

export type WellboreRecord = z.infer<typeof wellboreResponseSchema>;
export const wellboreGridSchema = z
  .strictObject({
    well_id: z.uuid(),
    versions: z.record(z.uuid(), z.iso.datetime()),
    rows: z.array(
      wellboreFields
        .omit({ well_id: true, planned_wellbore_id: true, sort_order: true })
        .extend({ id: z.uuid().optional() }),
    ),
  })
  .refine(({ rows, versions }) => {
    const ids = rows.flatMap((row) => (row.id ? [row.id] : []));
    return (
      new Set(ids).size === ids.length &&
      ids.every((id) => Object.hasOwn(versions, id))
    );
  }, "Invalid section IDs");
export type WellboreGrid = z.infer<typeof wellboreGridSchema>;
