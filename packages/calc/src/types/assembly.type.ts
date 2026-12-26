import type { MODE, TOOL } from "@daily-drilling-report/constants";
import type { Input, Ordered, Value } from "./shared.type";
import type { DiameterUnit, LengthUnit } from "./units.type";
export type ToolDimensions = { inner_diameter: Input; outer_diameter: Input };

type Part = Ordered & ToolDimensions & { length: Input };

export type Assembly = Part & {
  mode: (typeof MODE)[number];
  tool: (typeof TOOL)[number];
};

export type AssemblySection = Part & { assembly_id: string };

export type AssemblyInput = {
  assemblies: readonly Assembly[] | null;
  assemblySections: readonly AssemblySection[] | null;
  lengthUnit: LengthUnit;
  diameterUnit: DiameterUnit;
  uniformPipe?: ToolDimensions | null;
  bitFt: Input;
  returnFt: Input;
};

export type Displacement = {
  lengthFt: Value;
  odIn: Value;
  idIn: Value;
  closedBblFt: Value;
  internalBblFt: Value;
  steelBblFt: Value;
  closedBbl: Value;
  internalBbl: Value;
  steelBbl: Value;
  diagnostics: string[];
};
export type InsertedPart = Displacement & {
  id: string;
  assemblyId: string | null;
  topFt: number;
  bottomFt: number;
};
