import { check, pgTable, varchar } from "drizzle-orm/pg-core";

import { id, timestamps } from "./shared/columns";
import { trimmed } from "./shared/text";

export const project = pgTable(
  "project",
  {
    ...id,
    name: varchar({ length: 255 }).notNull(),
    // organization_id: uuid().references(() => organization.id),
    ...timestamps,
  },
  (table) => [
    check("project_name_valid", trimmed(table.name)),
    // uniqueIndex("project_organization_name_unique")
    //   .on(table.organization_id, sql`lower(${table.name})`)
    //   .where(sql`${table.organization_id} IS NOT NULL`),
    // uniqueIndex("project_unassigned_name_unique")
    //   .on(sql`lower(${table.name})`)
    //   .where(sql`${table.organization_id} IS NULL`),
  ],
);
