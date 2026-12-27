import { LAMINAR_FANNING_COEFFICIENT } from "../constants";
import type { FrictionInput, Value } from "../types";
import { classifyFlowRegime } from "./reynolds.calc";
import { positive } from "./shared";

function turbulentFactor(re: number, n: number) {
  const logN = Math.log10(n);
  const a = (logN + 3.93) / 50;
  const b = (1.75 - logN) / 7;
  return a / re ** b;
}

/** Dimensionless Fanning factor. Interpolate the unrounded endpoint values. */
export function calculateFanningFrictionFactor({
  region,
  reynoldsNumber: re,
  flowBehaviorIndex: n,
}: FrictionInput): Value {
  if (!positive(re) || !positive(n)) return null;
  const {
    lowerCriticalReynolds: lower,
    upperCriticalReynolds: upper,
    flowRegime,
  } = classifyFlowRegime(re, n);
  if (lower === null || upper === null) return null;

  const coefficient = LAMINAR_FANNING_COEFFICIENT[region];
  let factor: number;
  if (flowRegime === "laminar") {
    factor = coefficient / re;
  } else if (flowRegime === "turbulent") {
    factor = turbulentFactor(re, n);
  } else {
    const start = coefficient / lower;
    const end = turbulentFactor(upper, n);
    if (!positive(end)) return null;
    const fraction = (re - lower) / (upper - lower);
    factor = start + fraction * (end - start);
  }
  const rounded = Number(factor.toFixed(8));
  return positive(rounded) ? rounded : null;
}
