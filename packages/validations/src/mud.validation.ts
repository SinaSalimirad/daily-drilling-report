import { MUD_TYPE } from "@daily-drilling-report/constants";
import { z } from "zod";
import { measurement } from "./measurements";

export const mudTypeSchema = z.enum(MUD_TYPE);

export const createMudSchema = z.strictObject({
  well_id: z.uuid(),
  mud_type: mudTypeSchema.nullish(),
});

export type CreateMud = z.infer<typeof createMudSchema>;

const temperature = z.number().gt(-1000).lt(1000).multipleOf(0.01);
const reading = z.number().nonnegative().lt(1000).multipleOf(0.01);
const largeReading = z.number().nonnegative().lt(100_000).multipleOf(0.01);
const integerReading = z.int32().nonnegative();

export const createMudPropertySchema = z.strictObject({
  well_id: z.uuid(),
  mud_id: z.uuid(),
  snapshot_id: z.uuid().nullish(),
  sort_order: z.int32().positive(),

  depth: largeReading.nullish(),
  flowline_temp: temperature.nullish(),
  mud_weight: measurement.nullish(),
  funnel_vis: integerReading.nullish(),

  rpm_600: reading.nullish(),
  rpm_300: reading.nullish(),
  rpm_100: reading.nullish(),
  rpm_6: reading.nullish(),
  rpm_3: reading.nullish(),
  gel_10_sec: reading.nullish(),
  gel_10_min: reading.nullish(),

  hthp_fl: largeReading.nullish(),
  chlorides: integerReading.nullish(),
  total_hardness: integerReading.nullish(),
  electrical_stability: integerReading.nullish(),
  pom: z.number().nonnegative().lt(1000).multipleOf(0.001).nullish(),
});

export type CreateMudProperty = z.infer<typeof createMudPropertySchema>;
