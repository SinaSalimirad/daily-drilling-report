import type { Assembly } from "@daily-drilling-report/calc";
import type { AssemblyGrid } from "@daily-drilling-report/validations";
export type Scope = { wellId: string; storage: string; grid: AssemblyGrid };
export type Part = {
  id: string;
  name: string;
  length: string;
  od: string;
  bore: string;
};
export type ToolKind = Assembly["tool"];
export type Tool = Part & {
  weight?: string;
  grade?: string;
  tool: ToolKind | null;
  parts: Part[];
};
export type Equipment = { assembly: Tool[]; operating: Operating };
export type Operating = Record<"bit" | "total" | "start" | "pressure", string>;
