import {
  CUBIC_INCHES_PER_CUBIC_FOOT,
  CUBIC_INCHES_PER_GALLON,
  CUBIC_METERS_PER_BARREL,
  CUBIC_METERS_PER_CUBIC_FOOT,
  CUBIC_METERS_PER_GALLON,
  FAHRENHEIT_OFFSET,
  FAHRENHEIT_SCALE,
  GALLONS_PER_BARREL,
  KILOGRAMS_PER_POUND,
  KILOGRAMS_PER_TONNE,
  METERS_PER_FOOT,
  METERS_PER_INCH,
  MILLIMETERS_PER_INCH,
  SECONDS_PER_MINUTE,
} from "../constants";
import type { DensityUnit, DiameterUnit, Input, LengthUnit } from "../types";
import { finite } from "./shared";

const scale =
  (factor: number, offset = 0) =>
  (n: Input) =>
    n == null || !Number.isFinite(n) ? null : finite(n * factor + offset);

/** Apply conversions at full precision. Only temperature conversions require an additive offset. */
export const units = {
  mToFt: scale(1 / METERS_PER_FOOT),
  ftToM: scale(METERS_PER_FOOT),
  inToM: scale(METERS_PER_INCH),
  mmToIn: scale(1 / MILLIMETERS_PER_INCH),
  bblToGal: scale(GALLONS_PER_BARREL),
  galToIn3: scale(CUBIC_INCHES_PER_GALLON),
  ft3ToIn3: scale(CUBIC_INCHES_PER_CUBIC_FOOT),
  bblToFt3: scale(
    (GALLONS_PER_BARREL * CUBIC_INCHES_PER_GALLON) /
      CUBIC_INCHES_PER_CUBIC_FOOT,
  ),
  bblToM3: scale(CUBIC_METERS_PER_BARREL),
  m3ToBbl: scale(1 / CUBIC_METERS_PER_BARREL),
  galToM3: scale(CUBIC_METERS_PER_GALLON),
  galToBbl: scale(1 / GALLONS_PER_BARREL),
  gpmToBblMin: scale(1 / GALLONS_PER_BARREL),
  gpmToM3Sec: scale(CUBIC_METERS_PER_GALLON / SECONDS_PER_MINUTE),
  // Density conversion uses the ratio of cubic inches per cubic foot to cubic inches per gallon.
  ppgToPcf: scale(CUBIC_INCHES_PER_CUBIC_FOOT / CUBIC_INCHES_PER_GALLON),
  pcfToPpg: scale(CUBIC_INCHES_PER_GALLON / CUBIC_INCHES_PER_CUBIC_FOOT),
  // Convert the pound mass to kg and divide by the source volume expressed in m³.
  pcfToKgM3: scale(KILOGRAMS_PER_POUND / CUBIC_METERS_PER_CUBIC_FOOT),
  ppgToKgM3: scale(KILOGRAMS_PER_POUND / CUBIC_METERS_PER_GALLON),
  lbToTonnes: scale(KILOGRAMS_PER_POUND / KILOGRAMS_PER_TONNE),
  cToF: scale(FAHRENHEIT_SCALE, FAHRENHEIT_OFFSET),
  fToC: scale(1 / FAHRENHEIT_SCALE, -FAHRENHEIT_OFFSET / FAHRENHEIT_SCALE),
};

export function feet(n: Input, unit: LengthUnit) {
  return unit === "ft" ? finite(n) : unit === "m" ? units.mToFt(n) : null;
}
export function inches(n: Input, unit: DiameterUnit) {
  return unit === "in" ? finite(n) : unit === "mm" ? units.mmToIn(n) : null;
}
export function ppg(n: Input, unit: DensityUnit) {
  return unit === "ppg" ? finite(n) : unit === "pcf" ? units.pcfToPpg(n) : null;
}
