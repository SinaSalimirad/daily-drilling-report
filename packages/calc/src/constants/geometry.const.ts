import { CUBIC_INCHES_PER_GALLON } from "./units.const";

/** Circular volume in bbl = diameter² (in²) × length (ft) / 1029.4. */
export const VOLUME_FACTOR = 1029.4;
/** Mean velocity in ft/min from US gpm and squared diameters in inches. */
export const VELOCITY_FACTOR = Number(
  ((4 * CUBIC_INCHES_PER_GALLON) / (12 * Math.PI)).toFixed(4),
);

/** ROP in ft/h, bit diameter in inches and flow in gpm yield cuttings volume percent. */
export const CUTTINGS_CONCENTRATION_DIVISOR = 14.71;
