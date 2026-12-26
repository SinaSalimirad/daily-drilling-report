import { PIT_STATUS } from "@daily-drilling-report/constants";
import {
  integer,
  numeric,
  pgEnum,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const pitStatus = pgEnum("pit_status", PIT_STATUS);

export const pit = pgTable("pit", {
  ...id,
  sort_order: integer().notNull(),

  name: varchar({ length: 128 }).notNull().default("untitled"),
  capacity: numeric("capacity", {
    precision: 10,
    scale: 4,
    mode: "number",
  }),

  status: pitStatus(),

  well_id: uuid()
    .references(() => well.id)
    .notNull(),

  ...timestamps,
});
