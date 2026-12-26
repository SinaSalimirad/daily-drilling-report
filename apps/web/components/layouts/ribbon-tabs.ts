import type { ModuleItem } from "./report-modules";

type Slug = ModuleItem["slug"];

export type RibbonGroup = {
  label: string;
  large: Slug[];
  compact?: Slug[];
};

export const ribbonTabs: { name: string; groups: RibbonGroup[] }[] = [
  {
    name: "Home",
    groups: [
      { label: "Report", large: ["reports"], compact: ["wells", "wellbore"] },
      {
        label: "Equipment",
        large: ["assembly"],
        compact: ["pumps", "pump-readings"],
      },
      {
        label: "Drilling fluids",
        large: ["mud-properties"],
        compact: ["mud", "pits", "pit-readings"],
      },
      {
        label: "Calculations",
        large: ["circulation"],
        compact: ["geometry", "inventory", "rheology"],
      },
    ],
  },
  {
    name: "Well",
    groups: [
      { label: "Well records", large: ["wells", "reports"] },
      { label: "Hole sections", large: ["wellbore", "geometry"] },
      { label: "Drill string", large: ["assembly"] },
    ],
  },
  {
    name: "Equipment",
    groups: [
      { label: "Drill string", large: ["assembly", "geometry"] },
      { label: "Pump system", large: ["pumps", "pump-readings"] },
      { label: "Hydraulics", large: ["circulation"] },
    ],
  },
  {
    name: "Fluids",
    groups: [
      {
        label: "Drilling fluids",
        large: ["mud", "mud-properties", "rheology"],
      },
      {
        label: "Surface storage",
        large: ["pits", "pit-readings", "inventory"],
      },
      { label: "Hydraulics", large: ["circulation"] },
    ],
  },
  {
    name: "Calculations",
    groups: [
      {
        label: "Volumes",
        large: ["geometry"],
        compact: ["wellbore", "assembly"],
      },
      {
        label: "Flow",
        large: ["circulation"],
        compact: ["pump-readings", "pit-readings"],
      },
      {
        label: "Mud",
        large: ["inventory", "rheology"],
        compact: ["mud-properties", "pits"],
      },
    ],
  },
];

export const iconColors = {
  wells: "text-sky-800 fill-sky-100",
  reports: "text-green-700 fill-green-100",
  wellbore: "text-blue-700 fill-blue-100",
  assembly: "text-amber-700 fill-amber-100",
  pumps: "text-slate-600 fill-slate-200",
  "pump-readings": "text-blue-700",
  mud: "text-blue-600 fill-sky-100",
  "mud-properties": "text-teal-700 fill-teal-100",
  pits: "text-indigo-700 fill-indigo-100",
  "pit-readings": "text-cyan-700",
  geometry: "text-amber-700 fill-amber-100",
  circulation: "text-sky-700 fill-sky-100",
  inventory: "text-green-700",
  rheology: "text-violet-700",
} satisfies Record<Slug, string>;
