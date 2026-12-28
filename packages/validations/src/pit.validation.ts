import {
  PIT_STATUS,
  PIT_STATUS_VALUE as STATUS,
} from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement, volumeMeasurement } from "./measurements";

export const pitStatusSchema = z.enum(PIT_STATUS);

export const createPitSchema = z.strictObject({
  well_id: z.uuid(),
  sort_order: z.int32().positive(),
  name: z.string().trim().min(1).max(128).default("untitled"),
  capacity: volumeMeasurement.nullish(),
});

export type CreatePit = z.infer<typeof createPitSchema>;

export const storedPitReadingSchema = z.strictObject({
  well_id: z.uuid(),
  pit_id: z.uuid(),
  mud_id: z.uuid().nullish(),
  snapshot_id: z.uuid().nullish(),
  volume: volumeMeasurement.nullish(),
  mud_weight: measurement.nullish(),
  status: pitStatusSchema,
  is_onloop: z.boolean().nullable().default(null),
});

const readingInput = storedPitReadingSchema.extend({
  is_onloop: z.boolean().nullish(),
});
const readingFields = readingInput.omit({
  well_id: true,
  snapshot_id: true,
  pit_id: true,
});

function validateReading(
  row: z.infer<typeof readingFields>,
  ctx: z.RefinementCtx,
) {
  if (
    row.status !== STATUS.ACTIVE &&
    row.is_onloop !== undefined &&
    row.is_onloop !== false
  )
    ctx.addIssue({
      code: "custom",
      path: ["is_onloop"],
      message: "Only active pits can be connected or have unknown routing.",
    });
  if (row.status === STATUS.NOT_MUD) {
    if (row.mud_id != null)
      ctx.addIssue({
        code: "custom",
        path: ["mud_id"],
        message: "Leave mud empty for non-mud fluids.",
      });
  } else if ((row.volume ?? 0) > 0 && !row.mud_id) {
    ctx.addIssue({
      code: "custom",
      path: ["mud_id"],
      message: "Select a mud for a non-empty active or reserve pit.",
    });
  }
}
function normalizeRoute<
  T extends { status: string; is_onloop?: boolean | null },
>(row: T) {
  return {
    ...row,
    is_onloop: row.status === STATUS.ACTIVE ? (row.is_onloop ?? null) : false,
  };
}
export const createPitReadingSchema = readingInput
  .superRefine(validateReading)
  .transform(normalizeRoute);

export type CreatePitReading = z.infer<typeof createPitReadingSchema>;

export const pitQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
});

const rowFields = createPitSchema.omit({ well_id: true, sort_order: true });
const pitRow = rowFields
  .extend({
    id: z.uuid().optional(),
    reading: readingFields
      .superRefine(validateReading)
      .transform(normalizeRoute)
      .nullable(),
  })
  .superRefine(({ capacity, reading }, ctx) => {
    if (!reading) return;
    if (capacity != null && reading.volume != null && reading.volume > capacity)
      ctx.addIssue({
        code: "custom",
        path: ["reading", "volume"],
        message: "Volume exceeds pit capacity.",
      });
  });
const versions = z.record(z.uuid(), z.uuid());
export const pitGridSchema = pitQuerySchema
  .extend({
    versions,
    rows: pitRow.array(),
  })
  .refine(
    ({ versions, rows }) => {
      const ids = rows.flatMap((row) => (row.id ? [row.id] : []));
      return (
        new Set(ids).size === ids.length &&
        ids.every((id) => Object.hasOwn(versions, id))
      );
    },
    {
      path: ["rows"],
      message: "Pit IDs must be unique and belong to the loaded grid.",
    },
  );

// Older records can be read and corrected even when they fail new save checks.
export const pitResponseSchema = pitQuerySchema.extend({
  versions,
  rows: rowFields
    .extend({
      id: z.uuid(),
      reading: readingFields
        .extend({ is_onloop: z.boolean().nullable() })
        .nullable(),
    })
    .array(),
});
export type PitQuery = z.infer<typeof pitQuerySchema>;
export type PitGrid = z.infer<typeof pitGridSchema>;
export type PitResponse = z.infer<typeof pitResponseSchema>;
