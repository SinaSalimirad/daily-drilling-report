import type { ReportInput } from "../types";
import { calculateHydraulics } from "./circulation.calc";
import { calculatePits } from "./pit.calc";
import { calculatePumps } from "./pump.calc";

// Supply the actual geometry, equipment and routes effective at this report.
export function calculateReport(input: ReportInput) {
  const context = { well_id: input.well_id, snapshot_id: input.snapshot_id };
  const pits = calculatePits({ ...input.pits, ...context });
  const pumps = calculatePumps({ ...input.pumps, ...context });
  const hydraulics = calculateHydraulics({
    ...input.geometry,
    well_id: context.well_id,
    loopGpm: pumps.loopGpm,
    pumps: pumps.pumps,
    onLoopBbl: pits.onLoopBbl,
  });
  return { ...context, pits, pumps, hydraulics };
}
