import {
  calculateHydraulics,
  type HydraulicsInput,
} from "@daily-drilling-report/calc";

export const defaults = {
  flow: 525,
  pressure: 3200,
  weight: 11.6,
  rop: 65,
  motor: 360,
  surface: 145,
  tools: 90,
  diameter: 0.1,
  thickness: 0.06,
  gravity: 2.6,
};
export type Inputs = typeof defaults;
export type Mode = "virtual" | "actual";
export type Report = ReturnType<typeof calculateHydraulics>;

export const bit = { bitDiameterIn: 8.5, nozzles: [{ size: 16, count: 3 }] };
export const readings = { rpm_600: 64, rpm_300: 38, rpm_100: 14, rpm_3: 2 };
const well_id = "preview";
const well = {
  well_id,
  lengthUnit: "ft",
  depthUnit: "ft",
  diameterUnit: "in",
  toolDiameterUnit: "in",
  returnFt: 0,
  bitFt: 8500,
  totalFt: 8500,
  sections: [
    {
      id: "cased",
      well_id,
      section_type: "intermediate_casing",
      top_md: 0,
      bottom_md: 6200,
      inner_diameter: 10.05,
      outer_diameter: 10.75,
    },
    {
      id: "open",
      well_id,
      section_type: "open_hole",
      top_md: 6200,
      bottom_md: 8500,
      inner_diameter: 8.5,
      outer_diameter: null,
    },
  ],
  uniformPipe: { outer_diameter: 5, inner_diameter: 4.276 },
  assemblies: [
    {
      id: "heavy",
      mode: "simple",
      tool: "heavy_weight_drill_pipe",
      length: 690,
      outer_diameter: 5,
      inner_diameter: 3,
      sort_order: 1,
    },
    {
      id: "collar",
      mode: "simple",
      tool: "drill_collar",
      length: 485,
      outer_diameter: 6.5,
      inner_diameter: 2.875,
      sort_order: 2,
    },
    {
      id: "motor",
      mode: "simple",
      tool: "mud_motor",
      length: 25,
      outer_diameter: 6.75,
      inner_diameter: 3,
      sort_order: 3,
    },
  ],
  assemblySections: [],
  densityUnit: "ppg",
  rheology: readings,
  onLoopBbl: 320,
} satisfies Omit<HydraulicsInput, "loopGpm">;

export function preview(input: Inputs) {
  return calculateHydraulics({
    ...well,
    loopGpm: input.flow,
    mudWeight: input.weight,
    ropFtHr: input.rop,
    bit: { ...bit, standpipePressurePsi: input.pressure },
    cuttings: {
      diameterIn: input.diameter,
      thicknessIn: input.thickness,
      specificGravity: input.gravity,
    },
    equipmentLosses: {
      motorPsi: input.motor,
      downholeToolsPsi: input.tools,
      surfaceEquipmentPsi: input.surface,
    },
  });
}

export function display(value: number | null | undefined, digits = 2) {
  return value == null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}
