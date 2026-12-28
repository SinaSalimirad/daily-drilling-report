import {
  BOUNDARY_SHEAR_FACTOR,
  CUTTING_PPG_PER_SG,
  HIGH_SHEAR_SLIP_FACTOR,
  LOW_SHEAR_SLIP_FACTOR,
  PARTICLE_STRESS_FACTOR,
} from "../constants";
import type { SlipVelocityInput, Value } from "../types";
import { magnitude, positive, round4 } from "./shared";
import { units } from "./units";

/** Downward slip relative to the mud in one vertical annular interval. */
export function calculateSlipVelocity({
  diameterIn,
  thicknessIn,
  specificGravity,
  mudWeightPpg,
  flowRegime,
  na,
  ka,
}: SlipVelocityInput) {
  const diagnostics: string[] = [];
  function result(speed: Value) {
    const metric = units.ftToM(speed);
    return {
      ftMin: speed === null ? null : round4(speed),
      mMin: metric === null ? null : round4(metric),
      diagnostics,
    };
  }
  function unavailable(reason: string) {
    diagnostics.push(reason);
    return result(null);
  }
  const mud = magnitude(mudWeightPpg, "mud_weight", diagnostics, true);
  const sg = magnitude(
    specificGravity,
    "cutting_specific_gravity",
    diagnostics,
    true,
  );
  const diameter = magnitude(diameterIn, "cutting_diameter", diagnostics, true);
  const thickness = magnitude(
    thicknessIn,
    "cutting_thickness",
    diagnostics,
    true,
  );
  if (mud === null || sg === null || diameter === null || thickness === null)
    return result(null);

  const density = sg * CUTTING_PPG_PER_SG;
  const difference = density - mud;
  if (!positive(density)) return unavailable("invalid:cutting_density");
  // Allow for floating point error when converting mud weight from pcf.
  if (Math.abs(difference) <= Number.EPSILON * Math.max(density, mud))
    return result(0);
  if (difference < 0) return unavailable("cuttings_lighter_than_mud");
  if (!flowRegime) return unavailable("missing:flow_regime");
  if (flowRegime === "transitional")
    return unavailable("unsupported:transitional_flow");

  const rootMud = Math.sqrt(mud);
  const stress = PARTICLE_STRESS_FACTOR * Math.sqrt(thickness * difference);
  let speed = (HIGH_SHEAR_SLIP_FACTOR * stress) / rootMud;
  if (flowRegime === "laminar") {
    const n = magnitude(na, "na", diagnostics, true);
    const k = magnitude(ka, "ka", diagnostics, true);
    if (n === null || k === null) return result(null);
    const boundaryRate = BOUNDARY_SHEAR_FACTOR / (diameter * rootMud);
    const particleRate = (stress / k) ** (1 / n);
    // Above the boundary the particle uses the same branch as turbulent flow.
    if (particleRate < boundaryRate)
      speed =
        LOW_SHEAR_SLIP_FACTOR *
        stress *
        Math.sqrt((particleRate * diameter) / rootMud);
  }
  return positive(speed) ? result(speed) : unavailable("invalid:slip_velocity");
}
