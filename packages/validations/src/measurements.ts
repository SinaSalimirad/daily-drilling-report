import { z } from "zod";

export const measurement = z.number().nonnegative().lt(1000).multipleOf(0.0001);
export const lengthMeasurement = z
  .number()
  .nonnegative()
  .lt(1_000_000)
  .multipleOf(0.0001);
