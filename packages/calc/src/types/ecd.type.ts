import type { Input } from "./shared.type";

export type EcdInput = {
  mudWeightPpg: Input;
  annularLossPsi: Input;
  /** Vertical distance from the return level to the evaluation point. */
  verticalDepthFt: Input;
};

export type EffectiveMudWeightInput = {
  mudWeightPpg: Input;
  cuttingSpecificGravity: Input;
  returnFt: Input;
  depthFt: Input;
  /** Contiguous vertical intervals ordered from the return level down. */
  intervals:
    | readonly {
        topFt: number;
        bottomFt: number;
        annular: { cuttingsTransport: { concentrationPercent: Input } | null };
      }[]
    | null;
};
