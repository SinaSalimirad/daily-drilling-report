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
    sections: z.array(assemblySectionSchema).min(1),
  }),
]);

export type CreateAssembly = z.infer<typeof createAssemblySchema>;

export const assemblyQuerySchema = z.strictObject({
  well_id: z.uuid(),
});

const decimal = z
  .string()
  .trim()
  .max(64)
  .regex(/^(?:\d+\.?\d*|\.\d+)$/)
  .refine((v) => Number.isFinite(Number(v)));
const optionalDecimal = z.union([z.literal(""), decimal]);
export const operatingSchema = z
  .strictObject({
    bit: optionalDecimal,
    total: optionalDecimal,
    start: decimal,
    od: optionalDecimal,
    bore: optionalDecimal,
    pressure: optionalDecimal,
    // Stored alongside the pipe geometry, including the surface fill pipe.
    specs: z
      .record(
        z.union([z.uuid(), z.literal("uniform")]),
        z.strictObject({
          weight: optionalDecimal.refine((v) => !v || Number(v) > 0),
          grade: z.string().trim().max(40),
        }),
      )
      .optional(),
  })
  .refine(
    ({ bit, total, start, od, bore }) =>
      (!bit || Number(bit) >= Number(start)) &&
      (!total || Number(total) >= Number(bit || start)) &&
      (!od || measurement.positive().safeParse(Number(od)).success) &&
      (!bore ||
        (measurement.safeParse(Number(bore)).success &&
          Number(bore) < Number(od))),
    "Invalid operating depths or pipe diameters",
  );
const dimensions = {
  length: assemblySectionSchema.shape.length,
  outer_diameter: measurement.positive(),
  inner_diameter: measurement.nullable(),
};

function validBore(row: {
  inner_diameter: number | null;
  outer_diameter: number;
}) {
  return row.inner_diameter === null || row.inner_diameter < row.outer_diameter;
}
const boreIssue = {
  path: ["inner_diameter"],
  message: "ID must be smaller than OD.",
};
const namedSection = z
  .strictObject({
    id: z.uuid(),
    name: z.string().trim().min(1).max(128),
    ...dimensions,
  })
  .refine(validBore, boreIssue);

const toolFields = { id: z.uuid(), tool: assemblyToolSchema };
const gridRow = z.discriminatedUnion("mode", [
  z
    .strictObject({
      ...toolFields,
      mode: z.literal(ASSEMBLY_MODE.SIMPLE),
      ...dimensions,
    })
    .refine(validBore, boreIssue),
  z.strictObject({
    ...toolFields,
    mode: z.literal(ASSEMBLY_MODE.DETAILED),
    sections: z.array(namedSection).min(1),
  }),
]);

// The array positions define the order of both tools and components.
export const assemblyGridSchema = assemblyQuerySchema
  .extend({
    revision: z.uuid().nullable(),
    operating: operatingSchema.nullable(),
    rows: z.array(gridRow),
  })
  .refine(
    ({ rows }) => {
      const ids = rows.flatMap((row) =>
        row.mode === "simple"
          ? [row.id]
          : [row.id, ...row.sections.map((section) => section.id)],
      );
      return new Set(ids.map((id) => id.toLowerCase())).size === ids.length;
    },
    { path: ["rows"], message: "Tool and component IDs must be unique." },
  );

export type AssemblyQuery = z.infer<typeof assemblyQuerySchema>;
export type AssemblyGrid = z.infer<typeof assemblyGridSchema>;

// The largest OD represents the nominal diameter of a detailed bit.
export function assemblyBitDiameter(rows: AssemblyGrid["rows"]): number | null {
  const bits = rows.filter((row) => row.tool === "drill_bit");
  if (bits.length !== 1) return null;
  const bit = bits[0];
  return bit.mode === "simple"
    ? bit.outer_diameter
    : Math.max(...bit.sections.map((section) => section.outer_diameter));
}
