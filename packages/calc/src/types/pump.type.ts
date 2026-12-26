import type { Inventory } from "./inventory.type";
import type { Context, Input, Ordered } from "./shared.type";
import type { DiameterUnit } from "./units.type";
export type Pump = Ordered & { well_id: string; stroke_length: Input };

export type PumpReading = Context & {
  pump_id: string;
  liner_diameter: Input;
  efficiency_percent: Input;
  spm: Input;
};

export type PumpsInput = Inventory<Pump, PumpReading> & {
  strokeUnit: DiameterUnit;
  linerUnit: DiameterUnit;
  routes: Readonly<Record<string, boolean | null>> | null;
};
