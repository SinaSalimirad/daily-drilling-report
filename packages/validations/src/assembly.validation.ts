import { ASSEMBLY_MODE, TOOL } from "@daily-drilling-report/constants";
import { z } from "zod";
import { lengthMeasurement, measurement } from "./measurements";

export const assemblyToolSchema = z.enum(TOOL);

export const assemblySectionSchema = z.strictObject({
  length: lengthMeasurement.positive(),
  inner_diameter: measurement.nullish(),
  outer_diameter: measurement.nullish(),
});

const component = {
  sort_order: z.int32().positive(),
  tool: assemblyToolSchema,
};

export const createAssemblySchema = z.discriminatedUnion("mode", [
  z.strictObject({
    ...component,
    mode: z.literal(ASSEMBLY_MODE.SIMPLE).default(ASSEMBLY_MODE.SIMPLE),
    ...assemblySectionSchema.shape,
  }),
  z.strictObject({
    ...component,
    mode: z.literal(ASSEMBLY_MODE.DETAILED),
    sections: z.array(assemblySectionSchema).min(2),
  }),
]);

export type CreateAssembly = z.infer<typeof createAssemblySchema>;
