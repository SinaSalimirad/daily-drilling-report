import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

// Optional text uses NULL for absence. Reject blanks and outer whitespace.
export function trimmed(column: AnyPgColumn) {
  return sql`${column} <> '' AND ${column} !~ '^[[:space:]]|[[:space:]]$'`;
}
