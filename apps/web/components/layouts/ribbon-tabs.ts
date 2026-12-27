import type { RibbonTab } from "./_types/ribbon";

export const ribbonTabs: RibbonTab[] = [
  {
    name: "Home",
    groups: [
      { label: "Report", large: ["reports"], compact: ["wells", "wellbore"] },
      {
        label: "Equipment",
        large: ["assembly", "drill-string"],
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
      { label: "Drill string", large: ["assembly", "drill-string"] },
    ],
  },
  {
    name: "Equipment",
    groups: [
      {
        label: "Drill string",
        large: ["assembly", "drill-string", "geometry"],
      },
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
