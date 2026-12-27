import {
  type Assembly,
  type BoreSection,
  calculateHydraulics,
} from "@daily-drilling-report/calc";
import { assemblySectionSchema } from "@daily-drilling-report/validations";
import { label } from "../wellbore/_lib/grid";
import { numeric } from "../wellbore/_lib/model";

export type Part = {
  id: string;
  name: string;
  length: string;
  od: string;
  bore: string;
};
export type Tool = Part & { tool: Assembly["tool"]; parts: Part[] };
export type Equipment = { assembly: Tool[]; operating: typeof defaults };
export const defaults = {
  bit: "",
  total: "",
  start: "0",
  od: "",
  bore: "",
  pressure: "",
};
export const blank: Equipment = { assembly: [], operating: defaults };
export const newPart = (): Part => ({
  id: crypto.randomUUID(),
  name: "",
  length: "",
  od: "",
  bore: "",
});
export const toolName = (tool: Tool["tool"]) =>
  tool === "mwd" || tool === "lwd" ? tool.toUpperCase() : label(tool);
export const fmt = (n: number | null | undefined) =>
  n == null || !Number.isFinite(n)
    ? "—"
    : n.toLocaleString("en-US", { maximumFractionDigits: 4 });

function dimensions(p: Part) {
  return {
    length: numeric(p.length),
    outer_diameter: numeric(p.od),
    inner_diameter: numeric(p.bore),
  };
}
function diameterErrors(
  { od, bore }: Pick<Part, "od" | "bore">,
  required: boolean,
) {
  const outer = numeric(od),
    inner = numeric(bore);
  const errors: Partial<Record<"od" | "bore", string>> = {};
  const schema = assemblySectionSchema.shape;
  if (
    (required && outer === null) ||
    !schema.outer_diameter.safeParse(outer).success ||
    outer === 0
  )
    errors.od = "Enter a positive OD below 1,000 in (up to 4 decimals).";
  if (
    !schema.inner_diameter.safeParse(inner).success ||
    (inner !== null && outer !== null && inner >= outer)
  )
    errors.bore =
      "ID must be non-negative and smaller than OD (up to 4 decimals).";
  return errors;
}
export function partErrors(p: Part, component = false) {
  const errors: Partial<Record<keyof Part, string>> = diameterErrors(p, true);
  if (component && !p.name.trim()) errors.name = "Enter a component name.";
  if (!assemblySectionSchema.shape.length.safeParse(numeric(p.length)).success)
    errors.length =
      "Enter a positive length below 1,000,000 ft (up to 4 decimals).";
  return errors;
}
export function operatingErrors(o: Equipment["operating"]) {
  const errors: Partial<Record<keyof typeof defaults, string>> = diameterErrors(
    o,
    false,
  );
  for (const key of ["bit", "total", "start", "pressure"] as const) {
    const value = numeric(o[key]);
    if (value === null ? key === "start" : !Number.isFinite(value))
      errors[key] = "Enter a non-negative number.";
  }
  const start = numeric(o.start),
    bit = numeric(o.bit),
    total = numeric(o.total);
  if (start !== null && bit !== null && bit < start)
    errors.bit = "Bit MD must reach the return depth.";
  if (total !== null && total < (bit ?? start ?? 0))
    errors.total = "Total MD must reach the bit and return depth.";
  if (o.bore.trim() && !o.od.trim()) errors.od = "Enter pipe OD.";
  return errors;
}
export function preview(
  { assembly, operating: o }: Equipment,
  well_id: string,
  sections?: BoreSection[],
) {
  const errors = operatingErrors(o);
  const read = (key: keyof typeof defaults) =>
    errors[key] ? null : numeric(o[key]);
  return calculateHydraulics({
    well_id,
    sections: sections ?? null,
    depthUnit: "ft",
    diameterUnit: "in",
    lengthUnit: "ft",
    toolDiameterUnit: "in",
    bitFt: read("bit"),
    totalFt: read("total"),
    returnFt: read("start"),
    uniformPipe: { outer_diameter: read("od"), inner_diameter: read("bore") },
    assemblies: assembly.map((t, i) => ({
      id: t.id,
      sort_order: i + 1,
      tool: t.tool,
      mode: t.parts.length ? "detailed" : "simple",
      ...dimensions(t),
    })),
    assemblySections: assembly.flatMap((t) =>
      t.parts.map((p, i) => ({
        id: p.id,
        assembly_id: t.id,
        sort_order: i + 1,
        ...dimensions(p),
      })),
    ),
    loopGpm: null,
    onLoopBbl: null,
  });
}
export type Result = ReturnType<typeof preview>;
