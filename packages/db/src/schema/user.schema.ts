import { sql } from "drizzle-orm";
import {
  check,
  pgTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { trimmed } from "./shared/text";

export const user = pgTable(
  "user",
  {
    ...id,
    name: varchar({ length: 255 }).notNull(),
    username: varchar({ length: 255 }).notNull(),
    password_hash: text(),
    image: text(),
    role: text(),
    ...timestamps,
  },
  (table) => [
    check("user_name_valid", trimmed(table.name)),
    check("user_username_valid", trimmed(table.username)),
    check("user_password_hash_valid", trimmed(table.password_hash)),
    check("user_role_valid", trimmed(table.role)),
    uniqueIndex("user_username_unique").on(sql`lower(${table.username})`),
  ],
);
