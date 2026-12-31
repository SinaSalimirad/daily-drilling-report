import {
  PRODUCT_ORIGINS,
  PRODUCT_UNITS,
} from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { trimmed } from "./shared/text";

export const productUnit = pgEnum("product_unit", PRODUCT_UNITS);
export const productOrigin = pgEnum("product_origin", PRODUCT_ORIGINS);

export const product = pgTable(
  "product",
  {
    ...id,
    name: varchar({ length: 255 }).notNull(),
    unit: productUnit().notNull(),
    size: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
    length_m: numeric({ precision: 8, scale: 2, mode: "number" }),
    width_m: numeric({ precision: 8, scale: 2, mode: "number" }),
    specific_gravity: numeric({ precision: 6, scale: 3, mode: "number" }),
    ...timestamps,
  },
  (table) => [
    check("product_name_valid", trimmed(table.name)),
    check(
      "product_size_positive",
      sql`${table.size} > 0 AND ${table.size} <> 'NaN'::numeric`,
    ),
    check(
      "product_sg_positive",
      sql`${table.specific_gravity} > 0 AND ${table.specific_gravity} <> 'NaN'::numeric`,
    ),
    check(
      "product_equipment_measures",
      sql`${table.unit} <> 'equipment' OR (${table.size} = trunc(${table.size}) AND ${table.specific_gravity} IS NULL)`,
    ),
    check(
      "product_dimensions",
      sql`CASE WHEN ${table.unit}::text = 'm2' THEN
        ${table.size} = 1 AND ${table.specific_gravity} IS NULL AND
        coalesce(${table.length_m}, 0) > 0 AND ${table.length_m} <> 'NaN'::numeric AND
        coalesce(${table.width_m}, 0) > 0 AND ${table.width_m} <> 'NaN'::numeric
        ELSE ${table.length_m} IS NULL AND ${table.width_m} IS NULL END`,
    ),
    // Zero cannot be a valid specific gravity, so it represents an omitted value here.
    uniqueIndex("product_unique").on(
      sql`lower(${table.name})`,
      table.unit,
      table.size,
      sql`coalesce(${table.specific_gravity}, 0)`,
      sql`coalesce(${table.length_m}, 0)`,
      sql`coalesce(${table.width_m}, 0)`,
    ),
  ],
);

export const metadataProduct = pgTable(
  "metadata_product",
  {
    ...id,
    // project_id: uuid()
    //   .notNull()
    //   .references(() => projects.id),
    product_id: uuid()
      .notNull()
      .references(() => product.id),

    origin: productOrigin().notNull(),
    price: numeric({ precision: 14, scale: 5, mode: "number" }),

    ...timestamps,
  },
  (table) => [
    index("metadata_product_product_idx").on(table.product_id),
    check(
      "metadata_product_price_nonnegative",
      sql`${table.price} >= 0 AND ${table.price} <> 'NaN'::numeric`,
    ),
  ],
);
