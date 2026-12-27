import type { Input } from "./shared.type";

export type NozzleGroup = {
  /** Diameter in 32nds of an inch. */
  size: Input;
  count: Input;
};

export type BitInput = {
  bitDiameterIn?: Input;
  standpipePressurePsi?: Input;
  dischargeCoefficient?: Input;
  knownTfaIn2?: Input;
  nozzles?: readonly NozzleGroup[] | null;
};

export type BitHydraulicsInput = BitInput & {
  flowGpm: Input;
  mudWeightPpg: Input;
};
