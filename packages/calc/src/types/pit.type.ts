import type { PIT_STATUS } from "@daily-drilling-report/constants";
import type { Inventory } from "./inventory.type";
import type { Context, Input, Ordered, Value } from "./shared.type";
import type { DensityUnit } from "./units.type";
export type Pit = Ordered & { well_id: string; capacity: Input };

export type PitStatus = (typeof PIT_STATUS)[number];

export type PitReading = Context & {
  pit_id: string;
  status: PitStatus | null;
  volume: Input;
  mud_weight: Input;
  mud_id: string | null;
  is_onloop: boolean | null;
};

export type PitResult = {
  capacityBbl: Value;
  volumeBbl: Value;
  massTonnes: Value;
  status: PitStatus | null;
  onLoop: boolean | null;
};

export type PitsInput = Inventory<Pit, PitReading> & {
  densityUnit: DensityUnit;
  mudIds?: readonly string[];
};
