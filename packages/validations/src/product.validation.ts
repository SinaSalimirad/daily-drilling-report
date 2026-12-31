import {
  PRODUCT_ORIGINS,
  PRODUCT_UNITS,
} from "@daily-drilling-report/constants";
import { z } from "zod";

export { PRODUCT_ORIGINS, PRODUCT_UNITS };
export const productParamsSchema = z.strictObject({ id: z.uuid() });
const meters = z.number().positive().lt(1_000_000).multipleOf(0.01);
export const productInputSchema = z
  .strictObject({
    name: z.string().trim().min(1, "Enter a product name.").max(255),
    unit: z.enum(PRODUCT_UNITS),
    size: z.number().positive().lt(1_000_000_000).multipleOf(0.001),
    specific_gravity: z
      .number()
      .positive()
      .lt(1000)
      .multipleOf(0.001)
      .nullable(),
    length_m: meters.nullable(),
    width_m: meters.nullable(),
    origin: z.enum(PRODUCT_ORIGINS),
    price: z
      .number()
      .nonnegative()
      .lt(1_000_000_000)
      .multipleOf(0.00001)
      .nullable(),
  })
  .refine(
    (p) =>
      p.unit === "m2"
        ? p.length_m !== null &&
          p.width_m !== null &&
          p.specific_gravity === null &&
          p.size === 1
        : p.length_m === null && p.width_m === null,
    "Only dimensional products require length and width.",
  )
  .refine(
    (p) =>
      p.unit !== "equipment" ||
      (Number.isInteger(p.size) && p.specific_gravity === null),
    "Equipment requires a whole package size and no specific gravity.",
  );
export const productSchema = productInputSchema.safeExtend({ id: z.uuid() });
export type ProductInput = z.infer<typeof productInputSchema>;
export type Product = z.infer<typeof productSchema>;
