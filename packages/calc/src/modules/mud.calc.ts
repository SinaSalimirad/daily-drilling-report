import type { MudPropertyInput, RheologyInput, Snapshot } from "../types";
import { finite, magnitude, sameContext } from "./shared";

/** Derive two-point Bingham parameters from the same sample. Retain negative results for review. */
export function calculateRheology(sample: RheologyInput) {
  const diagnostics: string[] = [];
  const high = magnitude(sample.rpm_600, "rpm_600", diagnostics);
  const low = magnitude(sample.rpm_300, "rpm_300", diagnostics);
  // Plastic viscosity (cP) is R600 − R300. Subtract PV from R300 for yield point (lb/100 ft²).
  const pvCp = high === null || low === null ? null : high - low;
  const ypLbPer100Ft2 =
    pvCp === null || low === null ? null : finite(low - pvCp);
  const binghamNonnegative =
    pvCp === null || ypLbPer100Ft2 === null
      ? null
      : pvCp >= 0 && ypLbPer100Ft2 >= 0;
  if (binghamNonnegative === false) diagnostics.push("invalid:bingham");
  return { pvCp, ypLbPer100Ft2, binghamNonnegative, diagnostics };
}

/** Preserve the original sample and attach report metadata only for a matching well and snapshot. */
export function calculateMudProperty<T extends MudPropertyInput>(
  sample: T,
  report?: Snapshot | null,
) {
  const linked =
    report &&
    sameContext(sample, { well_id: report.well_id, snapshot_id: report.id })
      ? report
      : null;
  const rheology = calculateRheology(sample);
  return {
    sample,
    date: linked?.date ?? null,
    reportNo: linked?.report_no ?? null,
    ...rheology,
    diagnostics: [
      ...rheology.diagnostics,
      ...(linked ? [] : [report ? "invalid:snapshot" : "missing:snapshot"]),
    ],
  };
}
