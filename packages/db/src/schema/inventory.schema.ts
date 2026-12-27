import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { product } from "./product.schema";
import { id, timestamps } from "./shared/columns";
import { snapshot } from "./snapshot.schema";
import { well } from "./well.schema";

const count = () => integer().notNull().default(0);

export const inventory = pgTable(
  "inventory",
  {
    ...id,
    product_id: uuid()
      .notNull()
      .references(() => product.id),
    // project_id: uuid().references(() => project.id),
    well_id: uuid().references(() => well.id),
    snapshot_id: uuid(),
    initial: count(),
    used: count(),
    received: count(),
    returned: count(),
    ...timestamps,
  },
  (table) => [
    // check(
    //   "inventory_single_owner",
    //   sql`num_nonnulls(${table.project_id}, ${table.well_id}) = 1`,
    // ),
    check(
      "inventory_snapshot_requires_well",
      sql`${table.snapshot_id} IS NULL OR ${table.well_id} IS NOT NULL`,
    ),
    foreignKey({
      columns: [table.snapshot_id, table.well_id],
      foreignColumns: [snapshot.id, snapshot.well_id],
    }),
    // When project inventory is enabled, replace the well indexes with this constraint.
    // unique("inventory_scope_product_unique")
    //   .on(table.project_id, table.well_id, table.snapshot_id, table.product_id)
    //   .nullsNotDistinct(),
    uniqueIndex("inventory_well_product_unique")
      .on(table.well_id, table.product_id)
      .where(sql`${table.snapshot_id} IS NULL`),
    uniqueIndex("inventory_daily_product_unique")
      .on(table.well_id, table.snapshot_id, table.product_id)
      .where(sql`${table.snapshot_id} IS NOT NULL`),
    index("inventory_product_idx").on(table.product_id),
    ...[table.initial, table.used, table.received, table.returned].map(
      (column) =>
        check(`inventory_${column.name}_nonnegative`, sql`${column} >= 0`),
    ),
  ],
);
