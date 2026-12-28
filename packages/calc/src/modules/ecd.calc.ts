import { CUTTING_PPG_PER_SG, HYDROSTATIC_PSI_PER_FT_PPG } from "../constants";
import type { EcdInput, EffectiveMudWeightInput, Value } from "../types";
import { finite, positive, round4 } from "./shared";
import { units } from "./units";

function rounded(value: Value) {
  return value === null ? null : round4(value);
}

export function ecdAtDepth(
  depthFt: Value,
  returnFt: Value,
  mudWeightPpg: Value,
  lossPsi: Value,
  correctionFactor: Value,
) {
  if (depthFt === null || returnFt === null || depthFt <= returnFt) return null;
  const verticalDepthFt = depthFt - returnFt;
  const evaluate = (annularLossPsi: Value) => ({
    annularLossPsi: rounded(annularLossPsi),
    ...calculateEcd({ mudWeightPpg, annularLossPsi, verticalDepthFt }),
  });
  return {
    depthFt,
    verticalDepthFt,
    virtual: evaluate(lossPsi),
    actual:
      lossPsi !== null && positive(correctionFactor)
        ? evaluate(finite(lossPsi * correctionFactor))
        : null,
  };
}

/** Equivalent circulating density in a vertical well, excluding cuttings. */
export function calculateEcd({
  mudWeightPpg,
  annularLossPsi,
  verticalDepthFt,
}: EcdInput) {
  const loss = finite(annularLossPsi);
  const density =
    positive(mudWeightPpg) &&
    positive(verticalDepthFt) &&
    loss !== null &&
    loss >= 0
      ? finite(
          mudWeightPpg + loss / (HYDROSTATIC_PSI_PER_FT_PPG * verticalDepthFt),
        )
      : null;
  return { ecdPpg: rounded(density), ecdPcf: rounded(units.ppgToPcf(density)) };
}

/** Integrate the vertical mixture column. Friction is added separately by ecdAtDepth. */
export function calculateEffectiveMudWeight({
  mudWeightPpg,
  cuttingSpecificGravity,
  returnFt,
  depthFt,
  intervals,
}: EffectiveMudWeightInput) {
  const start = finite(returnFt);
  const end = finite(depthFt);
  if (
    !intervals ||
    !positive(mudWeightPpg) ||
    !positive(cuttingSpecificGravity) ||
    start === null ||
    start < 0 ||
    end === null ||
    end <= start
  )
    return null;

  let cursor = start;
  let weightedPercent = 0;
  for (const { topFt, bottomFt, annular } of intervals) {
    if (topFt !== cursor || !Number.isFinite(bottomFt) || bottomFt <= topFt)
      return null;
    const percent = finite(annular.cuttingsTransport?.concentrationPercent);
    if (percent === null || percent < 0 || percent > 100) return null;
    cursor = Math.min(bottomFt, end);
    weightedPercent += (cursor - topFt) * percent;
    if (cursor === end) break;
  }
  if (cursor !== end) return null;
  const concentrationPercent = weightedPercent / (end - start);
  const cuttingPpg = cuttingSpecificGravity * CUTTING_PPG_PER_SG;
  const effective =
    mudWeightPpg + (cuttingPpg - mudWeightPpg) * (concentrationPercent / 100);
  if (!positive(effective)) return null;
  return { concentrationPercent, effectiveMudWeightPpg: effective };
}
