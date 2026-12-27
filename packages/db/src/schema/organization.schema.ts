import { sql } from "drizzle-orm";
import { check, pgTable, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { trimmed } from "./shared/text";

export const organization = pgTable(
  "organization",
  {
    ...id,
    name: varchar({ length: 255 }).notNull(),
    ...timestamps,
  },
  (table) => [
    check("organization_name_valid", trimmed(table.name)),
    uniqueIndex("organization_name_unique").on(sql`lower(${table.name})`),
  ],
);
