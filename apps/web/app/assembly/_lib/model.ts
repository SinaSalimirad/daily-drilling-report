import { assemblySectionSchema } from "@daily-drilling-report/validations";
import { numeric } from "@/app/wellbore/_lib/model";
import { diameterErrors, type Result } from "@/lib/equipment";
import type { Part } from "@/types/equipment.type";
export const newPart = (): Part => ({
  id: crypto.randomUUID(),
  name: "",
  length: "",
  od: "",
  bore: "",
});
export function partErrors(p: Part, component = false) {
  const errors: Partial<Record<keyof Part, string>> = diameterErrors(p, true);
  if (component && !p.name.trim()) errors.name = "Enter a component name.";
  if (component && p.name.trim().length > 128)
    errors.name = "Use at most 128 characters.";
  if (!assemblySectionSchema.shape.length.safeParse(numeric(p.length)).success)
    errors.length =
      "Enter a positive length below 1,000,000 ft (up to 4 decimals).";
  return errors;
}

// Assembly previews start at the surface. Drill String uses the operating bit depth.
export function surfacePositions(tools: Result["assembly"]["tools"]) {
  let depth: number | null = 0;
  return tools.flatMap((tool) =>
    tool.parts.map((part) => {
      const topFt: number | null = depth;
      depth =
        topFt === null || part.lengthFt === null ? null : topFt + part.lengthFt;
      return { ...part, topFt, bottomFt: depth };
    }),
  );
}
