import {
  PRODUCT_ORIGINS,
  PRODUCT_UNITS,
} from "@daily-drilling-report/constants";
import { z } from "zod";
import { assemblyGridSchema } from "./assembly.validation";
import { snapshotBitSchema } from "./bit.validation";
import { snapshotHydraulicsSchema } from "./hydraulics.validation";
import {
  createMudPropertySchema,
  createMudSchema,
  singleHydraulicsSample,
} from "./mud.validation";
import { createPitSchema, storedPitReadingSchema } from "./pit.validation";
import { createPumpReadingSchema, createPumpSchema } from "./pump.validation";
import { wellboreResponseSchema } from "./wellbore.validation";

export const snapshotQuerySchema = z.strictObject({ well_id: z.uuid() });
export const snapshotParamsSchema = z.strictObject({ id: z.uuid() });
export const createSnapshotSchema = snapshotQuerySchema.extend({
  date: z.iso.date(),
  report_no: z.int32().positive(),
});
export type CreateSnapshot = z.infer<typeof createSnapshotSchema>;

const identity = { id: z.uuid() };
const count = z.int32().nonnegative();
export const inventoryItem = z.strictObject({
  ...identity,
  product_id: z.uuid().optional(),
  initial: count,
  used: count,
  received: count,
  returned: count,
  product: z.strictObject({
    ...identity,
    name: z.string(),
    unit: z.enum(PRODUCT_UNITS),
    size: z.number().positive(),
    length_m: z.number().positive().nullish(),
    width_m: z.number().positive().nullish(),
    specific_gravity: z.number().positive().nullable(),
    metadata: z.array(
      z.strictObject({
        ...identity,
        origin: z.enum(PRODUCT_ORIGINS),
        price: z.number().nonnegative().nullable(),
      }),
    ),
  }),
});

export const snapshotDocumentSchema = z
  .strictObject({
    version: z.literal(1),
    well: z.strictObject({ ...identity, name: z.string() }),
    assembly: assemblyGridSchema,
    bit: snapshotBitSchema.nullable().default(null),
    hydraulics: snapshotHydraulicsSchema.nullable().default(null),
    wellbores: wellboreResponseSchema.array(),
    pumps: createPumpSchema
      .extend({ ...identity, revision: z.uuid().optional() })
      .array(),
    pumpReadings: createPumpReadingSchema
      .omit({ snapshot_id: true })
      .extend(identity)
      .array(),
    pits: createPitSchema
      .extend({ ...identity, revision: z.uuid().optional() })
      .array(),
    pitReadings: storedPitReadingSchema
      .omit({ snapshot_id: true })
      .extend(identity)
      .array(),
    muds: createMudSchema
      .extend({
        ...identity,
        sort_order: z.int32().positive().optional(),
        revision: z.uuid().optional(),
      })
      .array(),
    mudProperties: createMudPropertySchema
      .omit({ snapshot_id: true })
      .extend(identity)
      .array(),
    inventory: inventoryItem.array(),
  })
  .refine((doc) => {
    const pumps = new Set(doc.pumps.map((row) => row.id));
    const pits = new Set(doc.pits.map((row) => row.id));
    const muds = new Set(doc.muds.map((row) => row.id));
    return (
      [
        doc.assembly,
        ...doc.wellbores,
        ...doc.pumps,
        ...doc.pits,
        ...doc.muds,
        ...doc.pumpReadings,
        ...doc.pitReadings,
        ...doc.mudProperties,
      ].every((row) => row.well_id === doc.well.id) &&
      doc.wellbores.every(
        (row) => row.planned_wellbore_id === (row.planned?.id ?? null),
      ) &&
      doc.pumpReadings.every((row) => pumps.has(row.pump_id)) &&
      doc.pitReadings.every(
        (row) => pits.has(row.pit_id) && (!row.mud_id || muds.has(row.mud_id)),
      ) &&
      singleHydraulicsSample(doc.mudProperties) &&
      doc.mudProperties.every((row) => muds.has(row.mud_id))
    );
  }, "Invalid snapshot reference");
export type SnapshotDocument = z.infer<typeof snapshotDocumentSchema>;
