import {
  createWellboreSchema,
  updateWellboreSchema,
  wellboreGridSchema,
  wellboreParamsSchema,
  wellboreQuerySchema,
  wellboreResponseSchema,
} from "@daily-drilling-report/validations";

export const WellboreModel = {
  params: wellboreParamsSchema,
  grid: wellboreGridSchema,
  query: wellboreQuerySchema,
  createBody: createWellboreSchema,
  updateBody: updateWellboreSchema,
  section: wellboreResponseSchema,
  list: wellboreResponseSchema.array(),
};
