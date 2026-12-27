import type { Input } from "./shared.type";

/** Set a known absent component to zero. Missing values are unknown. */
export type EquipmentLosses = {
  motorPsi: Input;
  downholeToolsPsi: Input;
  surfaceEquipmentPsi: Input;
};

export type PressureBalanceInput = EquipmentLosses & {
  drillStringPsi: Input;
  annularPsi: Input;
  bitPsi: Input;
  standpipePressurePsi: Input;
};
