import type { AssemblyInput, InsertedPart } from "./assembly.type";
import type { PowerLawRheologyInput } from "./mud.type";
import type { Input } from "./shared.type";
import type { BoreInput } from "./wellbore.type";

type Speed = { id: string; spm: Input; routed: boolean | null };

type Flow = {
  loopGpm: Input;
  onLoopBbl: Input;
  pumps?: readonly Speed[] | null;
};

export type Passage = "blocked" | "unknown" | "open";

export type InsertedString = { parts: InsertedPart[]; passage: Passage };

export type HydraulicsInput = Flow &
  BoreInput &
  Omit<AssemblyInput, "diameterUnit"> & {
    toolDiameterUnit: AssemblyInput["diameterUnit"];
    rheology?: PowerLawRheologyInput | null;
  };

export type CirculationInput = Flow & {
  internalBbl: Input;
  annularBbl: Input;
  passage: Passage;
};
