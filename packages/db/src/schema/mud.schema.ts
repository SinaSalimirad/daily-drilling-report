import { MUD_TYPE } from "@daily-drilling-report/constants";
import { pgEnum, pgTable, unique, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const mudType = pgEnum("mud_type", MUD_TYPE);

export const mud = pgTable(
  "mud",
  {
    ...id,

    mud_type: mudType(),

    well_id: uuid()
      .notNull()
      .references(() => well.id),

    ...timestamps,
  },
  (table) => [unique().on(table.id, table.well_id)],
);
