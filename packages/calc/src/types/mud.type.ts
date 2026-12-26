import type { Context, Input } from "./shared.type";

export type RheologyInput = { rpm_600: Input; rpm_300: Input };
export type MudPropertyInput = Context & RheologyInput;
