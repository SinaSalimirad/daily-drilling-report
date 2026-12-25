import { z } from "zod";
import { lengthMeasurement, measurement } from "./measurements";

export const assemblyToolSchema = z.enum([
  "drill_pipe",
  "heavy_weight_drill_pipe",
  "drill_collar",
  "drill_bit",
  "mud_motor",
  "stabilizer",
  "mwd",
  "lwd",
  "drilling_jar",
  "reamer",
  "crossover_sub",
  "float_sub",
  "bit_sub",
  "other",
]);

export const assemblySectionSchema = z.strictObject({
  length: lengthMeasurement.positive(),
  inner_diameter: measurement.nullish(),
  outer_diameter: measurement.nullish(),
});

const component = {
  sort_order: z.int32(),
  tool: assemblyToolSchema,
};

export const createAssemblySchema = z.discriminatedUnion("mode", [
  z.strictObject({
    ...component,
    mode: z.literal("simple").default("simple"),
    ...assemblySectionSchema.shape,
  }),
  z.strictObject({
    ...component,
    mode: z.literal("detailed"),
    sections: z.array(assemblySectionSchema).min(2),
  }),
]);

export type CreateAssembly = z.infer<typeof createAssemblySchema>;
