// Developer note: This schema not implemented completely

import { date, pgTable } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";

export const snapshot = pgTable("snapshot", {
  ...id,

  date: date(),
  ...timestamps,
});
