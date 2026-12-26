import { z } from "zod";

export const measurement = z.number().nonnegative().lt(1000).multipleOf(0.0001);
const largeMeasurement = z
  .number()
  .nonnegative()
  .lt(1_000_000)
  .multipleOf(0.0001);

export const lengthMeasurement = largeMeasurement;
export const volumeMeasurement = largeMeasurement;
