import type {
  AnnularViscosityInput,
  Input,
  PipeViscosityInput,
  Value,
} from "../types";
import { round4 } from "./shared";

function positive(value: Input): value is number {
  return value != null && Number.isFinite(value) && value > 0;
}

// DMR X411/X429 use ft/min and inches. The shear-rate factors are
// 8 × 12/60 for pipe and 12 × 12/60 for annulus. 1 poise = 100 cP.
function effectiveViscosityCp(
  n: Input,
  k: Input,
  velocityFtMin: Input,
  diameterIn: Input,
  region: "pipe" | "annulus",
): Value {
  if (
    !positive(n) ||
    !positive(k) ||
    !positive(velocityFtMin) ||
    !positive(diameterIn)
  )
    return null;
  const pipe = region === "pipe";
  const shearRate = ((pipe ? 1.6 : 2.4) * velocityFtMin) / diameterIn;
  const correction = pipe ? (3 * n + 1) / (4 * n) : (2 * n + 1) / (3 * n);
  const viscosity = round4(100 * k * shearRate ** (n - 1) * correction ** n);
  return positive(viscosity) ? viscosity : null;
}

export function calculatePipeEffectiveViscosity({
  np,
  kp,
  velocityFtMin,
  idIn,
}: PipeViscosityInput) {
  return effectiveViscosityCp(np, kp, velocityFtMin, idIn, "pipe");
}

export function calculateAnnularEffectiveViscosity({
  na,
  ka,
  velocityFtMin,
  boreDiameterIn,
  odIn,
}: AnnularViscosityInput) {
  if (!positive(boreDiameterIn) || !positive(odIn)) return null;
  return effectiveViscosityCp(
    na,
    ka,
    velocityFtMin,
    boreDiameterIn - odIn,
    "annulus",
  );
}
