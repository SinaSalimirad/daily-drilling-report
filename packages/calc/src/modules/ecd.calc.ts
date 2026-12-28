import { HYDROSTATIC_PSI_PER_FT_PPG } from "../constants";
import type { EcdInput, Value } from "../types";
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
