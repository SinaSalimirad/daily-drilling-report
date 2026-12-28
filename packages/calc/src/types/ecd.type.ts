import type { Input } from "./shared.type";

export type EcdInput = {
  mudWeightPpg: Input;
  annularLossPsi: Input;
  /** Vertical distance from the return level to the evaluation point. */
  verticalDepthFt: Input;
};
