import { WELLBORE_SECTION_TYPE } from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  check,
  integer,
  numeric,
  pgEnum,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const sectionType = pgEnum("section_type", WELLBORE_SECTION_TYPE);

export const wellbore = pgTable(
  "wellbore",
  {
    ...id,
    sort_order: integer().notNull(),
    section_type: sectionType().notNull(),

    top_md: numeric({ precision: 10, scale: 4, mode: "number" }),

    bottom_md: numeric({
      precision: 10,
      scale: 4,
      mode: "number",
    }),

    inner_diameter: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    outer_diameter: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    linear_weight: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    grade: varchar({
      length: 64,
    }),

    planned_wellbore_id: uuid().references(() => plannedWellbore.id),

    well_id: uuid()
      .references(() => well.id)
      .notNull(),

    ...timestamps,
  },
  (table) => [
    check("wellbore_sort_order_positive", sql`${table.sort_order} > 0`),
  ],
);

export const plannedWellbore = pgTable("planned_wellbore", {
  ...id,

  section_size: numeric({
    precision: 7,
    scale: 4,
    mode: "number",
  }),

  casing_size: numeric({
    precision: 7,
    scale: 4,
    mode: "number",
  }),

  section_td: numeric({
    precision: 10,
    scale: 4,
    mode: "number",
  }),

  ...timestamps,
});
