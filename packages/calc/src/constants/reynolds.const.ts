import {
  CUBIC_METERS_PER_GALLON,
  KILOGRAMS_PER_POUND,
  METERS_PER_FOOT,
  METERS_PER_INCH,
  SECONDS_PER_MINUTE,
} from "./units.const";

// Convert ppg, ft/min, inches and cP to SI for Re = ρVD/μ.
export const REYNOLDS_FACTOR = Number(
  (
    (KILOGRAMS_PER_POUND / CUBIC_METERS_PER_GALLON) *
    (METERS_PER_FOOT / SECONDS_PER_MINUTE) *
    METERS_PER_INCH *
    1000
  ).toFixed(4),
);

// Baker Hughes Drilling Fluids Reference Manual, ch. 9, critical Reynolds numbers.
export const LOWER_REYNOLDS_INTERCEPT = 3470;
export const UPPER_REYNOLDS_INTERCEPT = 4270;
export const REYNOLDS_INDEX_FACTOR = 1370;
