import type { RibbonTab } from "./_types/ribbon";

export const ribbonTabs: RibbonTab[] = [
  {
    name: "Home",
    groups: [
      { label: "Report", large: ["reports"], compact: ["wells", "wellbore"] },
      {
        label: "Equipment",
        large: ["assembly"],
        compact: ["pumps"],
      },
      {
        label: "Drilling fluids",
        large: ["mud-properties"],
        compact: ["pits"],
      },
      { label: "Inventory", large: ["inventory"], compact: ["products"] },
      {
        label: "Calculations",
        large: ["hydraulics", "circulation"],
        compact: ["geometry", "rheology"],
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
      {
        label: "Drill string",
        large: ["assembly", "geometry"],
      },
      { label: "Pump system", large: ["pumps"] },
      { label: "Hydraulics", large: ["hydraulics", "circulation"] },
    ],
  },
  {
    name: "Fluids",
    groups: [
      {
        label: "Drilling fluids",
        large: ["mud-properties", "rheology"],
      },
      {
        label: "Surface storage",
        large: ["pits"],
      },
      { label: "Hydraulics", large: ["hydraulics", "circulation"] },
    ],
  },
  {
    name: "Inventory",
    groups: [
      { label: "Materials", large: ["inventory", "products"] },
      { label: "Well records", large: ["reports", "wells"] },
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
        large: ["hydraulics", "circulation"],
        compact: ["pumps"],
      },
      {
        label: "Mud",
        large: ["rheology"],
        compact: ["mud-properties", "pits"],
      },
    ],
  },
];
