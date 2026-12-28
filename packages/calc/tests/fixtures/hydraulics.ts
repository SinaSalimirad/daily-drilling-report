import type { HydraulicsInput } from "../../src";

export const verticalWell = {
  well_id: "well",
  depthUnit: "ft",
  diameterUnit: "in",
  lengthUnit: "ft",
  toolDiameterUnit: "in",
  sections: [
    {
      id: "casing",
      well_id: "well",
      section_type: "surface_casing",
      top_md: 0,
      bottom_md: 3000,
      inner_diameter: 12,
      outer_diameter: 13,
    },
    {
      id: "hole",
      well_id: "well",
      section_type: "open_hole",
      top_md: 3000,
      bottom_md: 5000,
      inner_diameter: 8.5,
      outer_diameter: null,
    },
  ],
  returnFt: 0,
  bitFt: 5000,
  totalFt: 5000,
  assemblies: [],
  assemblySections: [],
  uniformPipe: { outer_diameter: 5, inner_diameter: 4 },
  mudWeight: 12,
  densityUnit: "ppg",
  rheology: { rpm_600: 64, rpm_300: 38, rpm_100: 14, rpm_3: 2 },
  loopGpm: 419,
  onLoopBbl: 100,
} satisfies HydraulicsInput;

export const drillingWell = {
  ...verticalWell,
  cuttings: { diameterIn: 0.03, thicknessIn: 0.02, specificGravity: 2.5 },
  bit: { bitDiameterIn: 8.5, knownTfaIn2: 0.65, standpipePressurePsi: 2500 },
  equipmentLosses: {
    motorPsi: 200,
    downholeToolsPsi: 30,
    surfaceEquipmentPsi: 40,
  },
  ropFtHr: 80,
  loopGpm: 500,
};

export function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Expected a calculated value");
  return value;
}
