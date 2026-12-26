import type { LucideIcon } from "lucide-react";

type ReportModule = {
  slug: string;
  name: string;
  icon: LucideIcon;
  description: string;
  fields: readonly string[];
};

export type ModuleGroup = {
  name: string;
  modules: readonly ReportModule[];
};
