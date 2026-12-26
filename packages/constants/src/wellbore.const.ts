export const OPEN_HOLE = "open_hole";

export const WELLBORE_SECTION_TYPE = [
  "conductor",
  "surface_casing",
  "intermediate_casing",
  "production_casing",
  "intermediate_liner",
  "production_liner",
  OPEN_HOLE,
] as const;
