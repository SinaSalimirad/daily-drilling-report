import type { HydraulicsInput } from "../../src";
import reports from "../fixtures/dmr.json";
import { verticalWell } from "../fixtures/hydraulics";

export const scenarios = reports.map((cells) => {
  const rheology = {
    rpm_600: cells.E302,
    rpm_300: cells.E303,
    rpm_100: cells.E304,
    rpm_3: cells.E305,
  };
  const cuttings = {
    diameterIn: cells.AP91,
    thicknessIn: cells.AP90,
    specificGravity: cells.X443,
  };
  const inputs = {
    ...verticalWell,
    rheology,
    cuttings,
    densityUnit: "pcf",
    mudWeight: cells.G393,
    loopGpm: cells.H431,
  } satisfies HydraulicsInput;

  return { cells, inputs };
});
