import type { WellboreRecord } from "@daily-drilling-report/validations";
import type { Row } from "@tanstack/react-table";
export type Section = {
  id: string;
  section_type: WellboreRecord["section_type"];
  top_md: string;
  bottom_md: string;
  outer_diameter: string;
  inner_diameter: string;
  linear_weight: string;
  grade: string;
  section_size: string;
  casing_size: string;
  section_td: string;
};
export type Column = {
  id: Exclude<keyof Section, "id">;
  label: string;
  unit?: string;
  options?: readonly string[];
  disabled?: (row: Section) => boolean;
  required?: boolean;
};
export type Draft = { baseline: WellboreRecord[]; rows: Section[] };
export type GridProps = { wellId: string; initial: WellboreRecord[] };
export type GeometryProps = {
  rows: Section[];
  active: string;
  choose: (id: string) => void;
};
export type CellsProps = {
  row: Row<Section>;
  errors: Map<string, string>;
  change: (key: Column["id"], value: string, group?: boolean) => void;
  paste: (col: number, text: string) => void;
  endEdit: () => void;
};
