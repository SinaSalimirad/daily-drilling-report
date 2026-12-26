import type { HydraulicsInput } from "./circulation.type";
import type { PitsInput } from "./pit.type";
import type { PumpsInput } from "./pump.type";
import type { Context } from "./shared.type";
export type ReportInput = Context & {
  pits: Omit<PitsInput, keyof Context>;
  pumps: Omit<PumpsInput, keyof Context>;
  geometry: Omit<
    HydraulicsInput,
    "well_id" | "loopGpm" | "onLoopBbl" | "pumps"
  >;
};
