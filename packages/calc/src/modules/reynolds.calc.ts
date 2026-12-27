import {
  LOWER_REYNOLDS_INTERCEPT,
  REYNOLDS_FACTOR,
  REYNOLDS_INDEX_FACTOR,
  UPPER_REYNOLDS_INTERCEPT,
} from "../constants";
import type { FlowRegime, Input, ReynoldsInput } from "../types";
import { positive, round4 } from "./shared";

/** Both critical values belong to the transition region. */
export function classifyFlowRegime(re: Input, n: Input) {
  const offset = positive(n) ? REYNOLDS_INDEX_FACTOR * n : null;
  const lower =
    offset === null ? null : round4(LOWER_REYNOLDS_INTERCEPT - offset);
  const upper =
    offset === null ? null : round4(UPPER_REYNOLDS_INTERCEPT - offset);
  if (!positive(lower) || !positive(upper)) {
    return {
      lowerCriticalReynolds: null,
      upperCriticalReynolds: null,
      flowRegime: null,
    };
  }

  let flowRegime: FlowRegime | null = null;
  if (positive(re)) {
    flowRegime =
      re < lower ? "laminar" : re > upper ? "turbulent" : "transitional";
  }
  return {
    lowerCriticalReynolds: lower,
    upperCriticalReynolds: upper,
    flowRegime,
  };
}

/** The effective viscosity already includes the power-law shear correction. */
export function calculateReynolds({
  mudWeightPpg,
  velocityFtMin,
  hydraulicDiameterIn,
  effectiveViscosityCp,
  flowBehaviorIndex,
}: ReynoldsInput) {
  let reynoldsNumber = null;
  if (
    positive(mudWeightPpg) &&
    positive(velocityFtMin) &&
    positive(hydraulicDiameterIn) &&
    positive(effectiveViscosityCp)
  ) {
    const re = round4(
      (REYNOLDS_FACTOR * mudWeightPpg * velocityFtMin * hydraulicDiameterIn) /
        effectiveViscosityCp,
    );
    if (positive(re)) reynoldsNumber = re;
  }
  return {
    reynoldsNumber,
    ...classifyFlowRegime(reynoldsNumber, flowBehaviorIndex),
  };
}
