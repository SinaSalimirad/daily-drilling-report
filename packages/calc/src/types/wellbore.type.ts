import type { WELLBORE_SECTION_TYPE } from "@daily-drilling-report/constants";
import type { Input } from "./shared.type";
import type { DiameterUnit, LengthUnit } from "./units.type";
export type BoreSection = {
  id: string;
  well_id: string;
  section_type: (typeof WELLBORE_SECTION_TYPE)[number];
  top_md: Input;
  bottom_md: Input;
  inner_diameter: Input;
  outer_diameter: Input;
};

export type BoreInput = {
  well_id: string;
  sections: readonly BoreSection[] | null;
  depthUnit: LengthUnit;
  diameterUnit: DiameterUnit;
  returnFt: Input;
  bitFt: Input;
  totalFt: Input;
};

export type BoreInterval = {
  topFt: number;
  bottomFt: number;
  lengthFt: number;
  diameterIn: number;
  sectionIds: string[];
  areaIn2: number;
  capacityBblFt: number;
  volumeBbl: number;
};
