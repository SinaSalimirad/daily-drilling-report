import {
  ANNULAR_LOG_FACTOR,
  ANNULAR_SHEAR_RATE_100,
  DIAL_TO_DYN_PER_CM2,
  PIPE_LOG_FACTOR,
  PIPE_SHEAR_RATE_300,
} from "../constants";
import type { PowerLawRheologyInput, Value } from "../types";
import { magnitude } from "./shared";

function round4(value: number) {
  return Number(value.toFixed(4));
}

/**
 * Fit pipe and annular power laws independently using the DMR conventions.
 * n is dimensionless. K is in dyn·s^n/cm². Round n before deriving K.
 */
export function calculatePowerLawRheology(sample: PowerLawRheologyInput) {
  const diagnostics: string[] = [];
  const reading = (key: keyof PowerLawRheologyInput) =>
    magnitude(sample[key], key, diagnostics, true);

  function fit(region: "pipe" | "annulus", high: Value, low: Value) {
    const invalid = { n: null, k: null };
    if (high === null || low === null) return invalid;

    const pipe = region === "pipe";
    const factor = pipe ? PIPE_LOG_FACTOR : ANNULAR_LOG_FACTOR;
    const n = round4(factor * Math.log10(high / low));
    if (!Number.isFinite(n) || n <= 0) {
      diagnostics.push(`invalid:${region}:n`);
      return invalid;
    }

    // DMR!O403 and O405 use R300 for pipe and R100 for annulus.
    const stress = DIAL_TO_DYN_PER_CM2 * (pipe ? low : high);
    const rate = pipe ? PIPE_SHEAR_RATE_300 : ANNULAR_SHEAR_RATE_100;
    const k = round4(stress / rate ** n);
    if (!Number.isFinite(k) || k <= 0) {
      diagnostics.push(`invalid:${region}:k`);
      return invalid;
    }
    return { n, k };
  }

  const pipe = fit("pipe", reading("rpm_600"), reading("rpm_300"));
  const annulus = fit("annulus", reading("rpm_100"), reading("rpm_3"));
  return { np: pipe.n, kp: pipe.k, na: annulus.n, ka: annulus.k, diagnostics };
}
