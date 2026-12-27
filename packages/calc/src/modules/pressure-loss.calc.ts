import type { PressureLossInput } from "../types";
import { intervalPressure } from "./pressure-loss.internal";
import { round4 } from "./shared";

export function calculatePressureLoss(input: PressureLossInput) {
  const { pressureGradientPsiFt, pressureLossPsi } = intervalPressure(input);
  return {
    pressureGradientPsiFt,
    pressureLossPsi: pressureLossPsi === null ? null : round4(pressureLossPsi),
  };
}
