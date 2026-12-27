import {
  BIT_PRESSURE_DIVISOR,
  DEFAULT_DISCHARGE_COEFFICIENT,
  HYDRAULIC_HP_DIVISOR,
  IMPACT_FORCE_FACTOR,
  JET_VELOCITY_DIVISOR,
  NOZZLE_SIZES_PER_INCH,
} from "../constants";
import type { BitHydraulicsInput, BitInput, Value } from "../types";
import { finite, magnitude, positive, round4 } from "./shared";

function totalFlowArea(
  { knownTfaIn2, nozzles }: BitInput,
  diagnostics: string[],
): Value {
  // A supplied override is authoritative, even if it needs correction.
  if (knownTfaIn2 != null)
    return magnitude(knownTfaIn2, "known_tfa", diagnostics, true);
  if (!nozzles?.length) {
    diagnostics.push("missing:tfa");
    return null;
  }

  let area = 0;
  let complete = true;
  for (const [i, group] of nozzles.entries()) {
    const size = magnitude(group.size, `nozzle:${i}:size`, diagnostics, true);
    const count = magnitude(
      group.count,
      `nozzle:${i}:count`,
      diagnostics,
      true,
    );
    if (count !== null && !Number.isSafeInteger(count))
      diagnostics.push(`invalid:nozzle:${i}:count`);
    if (size === null || count === null || !Number.isSafeInteger(count)) {
      complete = false;
      continue;
    }
    area += ((count * Math.PI) / 4) * (size / NOZZLE_SIZES_PER_INCH) ** 2;
  }
  return complete ? magnitude(area, "tfa", diagnostics, true) : null;
}

function output(value: Value) {
  return value === null ? null : finite(round4(value));
}

/** Theoretical nozzle results use one common TFA and flow rate. SPP supplies system power. */
export function calculateBitHydraulics(input: BitHydraulicsInput) {
  const diagnostics: string[] = [];
  const tfa = totalFlowArea(input, diagnostics);
  const q = magnitude(input.flowGpm, "flow", diagnostics);
  const mw = magnitude(input.mudWeightPpg, "mud_weight", diagnostics, true);
  const diameter = magnitude(
    input.bitDiameterIn,
    "bit_diameter",
    diagnostics,
    true,
  );
  const spp = magnitude(
    input.standpipePressurePsi,
    "standpipe_pressure",
    diagnostics,
  );
  const cd = magnitude(
    input.dischargeCoefficient ?? DEFAULT_DISCHARGE_COEFFICIENT,
    "discharge_coefficient",
    diagnostics,
    true,
  );
  const bitArea = diameter === null ? null : (Math.PI / 4) * diameter ** 2;
  const jet =
    q !== null && tfa !== null ? q / (JET_VELOCITY_DIVISOR * tfa) : null;
  const pressure =
    q !== null && mw !== null && cd !== null && tfa !== null
      ? finite((mw * q ** 2) / (BIT_PRESSURE_DIVISOR * cd ** 2 * tfa ** 2))
      : null;
  const hp =
    pressure !== null && q !== null
      ? (pressure * q) / HYDRAULIC_HP_DIVISOR
      : null;
  const impact =
    pressure !== null && mw !== null && q !== null && cd !== null
      ? IMPACT_FORCE_FACTOR * cd * q * Math.sqrt(mw * pressure)
      : null;
  if (spp === 0) diagnostics.push("zero:standpipe_pressure");
  if (pressure !== null && spp !== null && pressure > spp)
    diagnostics.push("bit_pressure_exceeds_spp");

  return {
    tfaIn2: tfa === null ? null : Number(tfa.toFixed(8)),
    dischargeCoefficient: cd,
    pressureLossPsi: output(pressure),
    pressureDropPercent: output(
      pressure !== null && positive(spp) ? (100 * pressure) / spp : null,
    ),
    jetVelocityFtSec: output(jet),
    bitHhp: output(hp),
    hsi: output(hp !== null && positive(bitArea) ? hp / bitArea : null),
    systemHhp: output(
      q !== null && spp !== null ? (q * spp) / HYDRAULIC_HP_DIVISOR : null,
    ),
    impactForceLbf: output(impact),
    impactForcePerIn2: output(
      impact !== null && positive(bitArea) ? impact / bitArea : null,
    ),
    diagnostics,
  };
}
