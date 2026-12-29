import type { Section } from "../_types/grid";
import { numeric } from "./model";

export const sectionColors: Record<Section["section_type"], string> = {
  conductor: "#92400e",
  surface_casing: "#1d4ed8",
  intermediate_casing: "#7c3aed",
  production_casing: "#047857",
  intermediate_liner: "#0e7490",
  production_liner: "#be185d",
  open_hole: "#c2410c",
};

export function measurement(text: string) {
  const n = numeric(text);
  return Number.isFinite(n) ? n : null;
}
