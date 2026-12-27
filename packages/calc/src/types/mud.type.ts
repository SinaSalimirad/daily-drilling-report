import type { Context, Input } from "./shared.type";

export type RheologyInput = { rpm_600: Input; rpm_300: Input };
export type MudPropertyInput = Context & RheologyInput;

export type PowerLawRheologyInput = Partial<RheologyInput> & {
  rpm_100?: Input;
  rpm_3?: Input;
};

export type PipeViscosityInput = {
  np: Input;
  kp: Input;
  velocityFtMin: Input;
  idIn: Input;
};

export type AnnularViscosityInput = {
  na: Input;
  ka: Input;
  velocityFtMin: Input;
  boreDiameterIn: Input;
  odIn: Input;
};
