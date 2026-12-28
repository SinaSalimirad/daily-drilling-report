import { CUTTINGS_CONCENTRATION_DIVISOR } from "../constants";
import type { CuttingsTransportInput, Value } from "../types";
import { finite, magnitude, positive, round4 } from "./shared";
import { units } from "./units";

function rounded(value: Value) {
  return value === null ? null : round4(value);
}

/** Baker Hughes INTEQ, Fig. 4-6. Positive velocity is toward the return level. */
export function calculateCuttingsTransport({
  annularVelocityFtMin,
  slipVelocityFtMin,
  lengthFt,
  flowGpm,
  bitDiameterIn,
  ropFtHr,
}: CuttingsTransportInput) {
  const diagnostics: string[] = [];
  const annular = magnitude(
    annularVelocityFtMin,
    "annular_velocity",
    diagnostics,
  );
  const slip = magnitude(slipVelocityFtMin, "slip_velocity", diagnostics);
  const length = magnitude(lengthFt, "interval_length", diagnostics, true);
  const net = annular !== null && slip !== null ? annular - slip : null;
  if (net !== null && net <= 0) diagnostics.push("no_upward_transport");
  const efficiency =
    net !== null && positive(annular) ? finite(net / annular) : null;
  const travelMinutes =
    positive(net) && length !== null ? finite(length / net) : null;
  // The bit generates cuttings once. Local geometry affects only the transport efficiency.
  function concentrationPercent(): Value {
    if (!positive(efficiency) || ropFtHr == null) return null;
    const rop = magnitude(ropFtHr, "rop", diagnostics);
    const flow = magnitude(flowGpm, "flow", diagnostics, true);
    if (rop === null || flow === null) return null;
    if (rop === 0) return 0;

    const diameter = magnitude(
      bitDiameterIn,
      "bit_diameter",
      diagnostics,
      true,
    );
    if (diameter === null) return null;
    const percent =
      (rop * diameter ** 2) /
      (CUTTINGS_CONCENTRATION_DIVISOR * efficiency * flow);
    if (positive(percent) && percent <= 100) return round4(percent);
    diagnostics.push("invalid:cuttings_concentration");
    return null;
  }

  return {
    concentrationPercent: concentrationPercent(),
    ftMin: rounded(net),
    mMin: rounded(units.ftToM(net)),
    efficiencyPercent:
      efficiency === null ? null : rounded(finite(efficiency * 100)),
    travelMinutes: rounded(travelMinutes),
    diagnostics,
  };
}
