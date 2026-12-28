import type { AssemblyInput, InsertedPart } from "./assembly.type";
import type { BitInput } from "./bit.type";
import type { PowerLawRheologyInput } from "./mud.type";
import type { EquipmentLosses } from "./pressure-balance.type";
import type { Input } from "./shared.type";
import type { DensityUnit } from "./units.type";
import type { BoreInput } from "./wellbore.type";

type Speed = { id: string; spm: Input; routed: boolean | null };

type Flow = {
  loopGpm: Input;
  onLoopBbl: Input;
  pumps?: readonly Speed[] | null;
};

export type Passage = "blocked" | "unknown" | "open";

export type InsertedString = { parts: InsertedPart[]; passage: Passage };

export type CuttingsInput = {
  diameterIn: Input;
  thicknessIn: Input;
  specificGravity: Input;
};

export type SlipVelocityInput = CuttingsInput & {
  mudWeightPpg: Input;
  flowRegime: FlowRegime | null;
  na: Input;
  ka: Input;
};

export type CuttingsTransportInput = {
  annularVelocityFtMin: Input;
  slipVelocityFtMin: Input;
  lengthFt: Input;
  flowGpm: Input;
  bitDiameterIn: Input;
  ropFtHr: Input;
};

export type HydraulicsInput = Flow &
  BoreInput &
  Omit<AssemblyInput, "diameterUnit"> & {
    toolDiameterUnit: AssemblyInput["diameterUnit"];
    rheology?: PowerLawRheologyInput | null;
    bit?: BitInput | null;
    equipmentLosses?: EquipmentLosses | null;
    cuttings?: CuttingsInput | null;
    ropFtHr?: Input;
    mudWeight?: Input;
    densityUnit?: DensityUnit;
  };

export type CirculationInput = Flow & {
  internalBbl: Input;
  annularBbl: Input;
  passage: Passage;
};

export type FlowRegime = "laminar" | "transitional" | "turbulent";

export type ReynoldsInput = {
  mudWeightPpg: Input;
  velocityFtMin: Input;
  hydraulicDiameterIn: Input;
  effectiveViscosityCp: Input;
  flowBehaviorIndex: Input;
};

export type FrictionInput = {
  region: "pipe" | "annulus";
  reynoldsNumber: Input;
  flowBehaviorIndex: Input;
};

export type PressureLossInput = {
  frictionFactor: Input;
  mudWeightPpg: Input;
  velocityFtMin: Input;
  hydraulicDiameterIn: Input;
  lengthFt: Input;
};
