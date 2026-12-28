import { sql } from "drizzle-orm";
import { check, numeric, pgTable, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./shared/columns";
import { well } from "./well.schema";

const value = (precision: number) =>
  numeric({ precision, scale: 4, mode: "number" });

// One set of current inputs per well. SPP and measured depths stay in assembly_grid.
export const hydraulics = pgTable(
  "hydraulics",
  {
    well_id: uuid()
      .primaryKey()
      .references(() => well.id),
    revision: uuid().notNull().defaultRandom(),
    rop_ft_hr: value(10),
    motor_loss_psi: value(10),
    downhole_tools_loss_psi: value(10),
    surface_equipment_loss_psi: value(10),
    cutting_diameter_in: value(7),
    cutting_thickness_in: value(7),
    cutting_specific_gravity: value(7),
    ...timestamps,
  },
  (table) => [
    ...[
      table.rop_ft_hr,
      table.motor_loss_psi,
      table.downhole_tools_loss_psi,
      table.surface_equipment_loss_psi,
    ].map((column) =>
      check(
        `hydraulics_${column.name}_nonnegative`,
        sql`${column} >= 0 AND ${column} <> 'NaN'::numeric`,
      ),
    ),
    ...[
      table.cutting_diameter_in,
      table.cutting_thickness_in,
      table.cutting_specific_gravity,
    ].map((column) =>
      check(
        `hydraulics_${column.name}_positive`,
        sql`${column} > 0 AND ${column} <> 'NaN'::numeric`,
      ),
    ),
  ],
);
