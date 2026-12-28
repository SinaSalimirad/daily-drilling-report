import { numeric, pgTable, uuid, varchar } from "drizzle-orm/pg-core";
import { assemblyGrid } from "./assembly.schema";
import { id, timestamps } from "./shared/columns";

export const bit = pgTable("bit", {
  ...id,
  grid_id: uuid()
    .notNull()
    .references(() => assemblyGrid.id),
  bit_type: varchar({ length: 128 }),
  inner_diameter: numeric({
    precision: 7,
    scale: 4,
    mode: "number",
  }),
  discharge_coefficient: numeric({
    precision: 8,
    scale: 6,
    mode: "number",
  }),

  known_tfa_in2: numeric({
    precision: 14,
    scale: 8,
    mode: "number",
  }),

  ...timestamps,
});
