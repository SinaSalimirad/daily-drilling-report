import {
  CUBIC_METERS_PER_GALLON,
  KILOGRAMS_PER_POUND,
  METERS_PER_FOOT,
  METERS_PER_INCH,
  SECONDS_PER_MINUTE,
} from "./units.const";

const pascalsPerPsi = (KILOGRAMS_PER_POUND * 9.80665) / METERS_PER_INCH ** 2;
const kgM3PerPpg = KILOGRAMS_PER_POUND / CUBIC_METERS_PER_GALLON;
const mSecPerFtMin = METERS_PER_FOOT / SECONDS_PER_MINUTE;

// ΔP = 2 f ρ v² L / D with Fanning f. Field units: psi, ppg, ft/min, ft, in.
export const FANNING_PRESSURE_DIVISOR = Number(
  (
    (pascalsPerPsi * METERS_PER_INCH) /
    (2 * kgM3PerPpg * mSecPerFtMin ** 2 * METERS_PER_FOOT)
  ).toFixed(4),
);

// Conventional field-unit hydrostatic pressure gradient (psi/ft per ppg).
export const HYDROSTATIC_PSI_PER_FT_PPG = 0.052;
