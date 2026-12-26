import { MUD_SYSTEM_TYPE, MUD_TYPE } from "@daily-drilling-report/constants";
import { numeric, pgEnum, pgTable, uuid } from "drizzle-orm/pg-core";
import { pitStatus } from "./pit.schema";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const mudSystemType = pgEnum("mud_system_type", MUD_SYSTEM_TYPE);
export const mudType = pgEnum("mud_type", MUD_TYPE);

export const mud = pgTable("mud", {
  ...id,

  system_type: mudSystemType(),

  well_id: uuid()
    .notNull()
    .references(() => well.id),

  ...timestamps,
});

export const mudAccounting = pgTable("mud_accounting", {
  ...id,

  volume: numeric("volume", {
    precision: 10,
    scale: 4,
    mode: "number",
  }),

  status: pitStatus(),

  mud_type: mudType(),

  well_id: uuid()
    .notNull()
    .references(() => well.id),

  ...timestamps,
});
