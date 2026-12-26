import {
  createWellSchema,
  updateWellSchema,
  wellParamsSchema,
} from "@daily-drilling-report/validations";
import { t } from "elysia";

const well = t.Object({
  id: t.String({ format: "uuid" }),
  name: t.String(),
  created_at: t.String({ format: "date-time" }),
  updated_at: t.String({ format: "date-time" }),
});

export const WellModel = {
  params: wellParamsSchema,
  createBody: createWellSchema,
  updateBody: updateWellSchema,
  well,
  list: t.Array(well),
} as const;

export type WellResponse = typeof well.static;
