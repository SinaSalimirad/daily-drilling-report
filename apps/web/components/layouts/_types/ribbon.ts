import type { reportModules } from "../report-modules";

type Slug = (typeof reportModules)[number]["slug"];

export type RibbonGroup = {
  label: string;
  large: Slug[];
  compact?: Slug[];
};

export type RibbonTab = { name: string; groups: RibbonGroup[] };
export type CommandProps = { slug: Slug; large?: boolean };
export type CommandGroupProps = { group: RibbonGroup };
