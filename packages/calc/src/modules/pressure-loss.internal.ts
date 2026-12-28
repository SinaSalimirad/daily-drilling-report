import { FANNING_PRESSURE_DIVISOR } from "../constants";
import type { PressureLossInput, Value } from "../types";
import { finite, positive, round4, sum } from "./shared";

/** Keep unrounded losses until all segments of a path have been added. */
export function intervalPressure({
  frictionFactor,
  mudWeightPpg,
  velocityFtMin,
  hydraulicDiameterIn,
  lengthFt,
}: PressureLossInput) {
  if (
    !positive(frictionFactor) ||
    !positive(mudWeightPpg) ||
    !positive(velocityFtMin) ||
    !positive(hydraulicDiameterIn) ||
    !positive(lengthFt)
  )
    return { pressureGradientPsiFt: null, pressureLossPsi: null };

  const gradient =
    (frictionFactor * mudWeightPpg * velocityFtMin ** 2) /
    (FANNING_PRESSURE_DIVISOR * hydraulicDiameterIn);
  return {
    pressureGradientPsiFt: finite(Number(gradient.toFixed(8))),
    pressureLossPsi: finite(gradient * lengthFt),
  };
}

function rounded(value: Value) {
  return value === null ? null : round4(value);
}

type Flow = { pressureLossPsi: Value };
type Interval = {
  internal: Flow | null;
  annular: Flow;
  fixedLoss: "motor" | "bit" | null;
};

function annularFriction(interval: Interval) {
  return interval.fixedLoss === "bit" ? 0 : interval.annular.pressureLossPsi;
}

/** Friction only, between return MD and bit MD. Incomplete paths remain unknown. */
export function pressureTotals(intervals: readonly Interval[] | null) {
  const pipe = intervals
    ? sum(intervals.map((i) => (i.fixedLoss ? 0 : i.internal?.pressureLossPsi)))
    : null;
  const annulus = intervals ? sum(intervals.map(annularFriction)) : null;
  return {
    pipe,
    annulus,
    pressureLoss: {
      drillStringPsi: rounded(pipe),
      annularPsi: rounded(annulus),
      combinedPsi: rounded(sum([pipe, annulus])),
    },
  };
}

// Wellbore geometry splits at casing bottoms before intersecting the string.
// Never include losses below the shoe, or treat a missing boundary as zero.
export function shoePressureLoss(
  intervals: readonly (Interval & { bottomFt: number })[] | null,
  shoeFt: Value,
) {
  if (!intervals || shoeFt === null) return null;
  const last = intervals.findIndex((row) => row.bottomFt === shoeFt);
  return last < 0
    ? null
    : sum(intervals.slice(0, last + 1).map(annularFriction));
}
