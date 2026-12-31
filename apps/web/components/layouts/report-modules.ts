import {
  Activity,
  Boxes,
  Cylinder,
  Database,
  FlaskConical,
  GaugeCircle,
  Layers,
  ListChecks,
  Package,
  Ruler,
  Settings2,
  Warehouse,
  Waypoints,
} from "lucide-react";

import type { ModuleGroup } from "./_types/report-module";

export const moduleGroups = [
  {
    name: "Well",
    modules: [
      {
        slug: "wells",
        name: "Wells",
        icon: Database,
        description: "Well identification and registration",
        fields: ["Well name", "Created", "Last updated"],
      },
      {
        slug: "reports",
        name: "Daily reports",
        icon: ListChecks,
        description: "Report numbers and dates by well",
        fields: ["Well", "Report number", "Report date"],
      },
      {
        slug: "wellbore",
        name: "Wellbore",
        icon: Layers,
        description: "Actual and planned hole sections",
        fields: [
          "Section type",
          "Bottom MD",
          "Inner diameter",
          "Outer diameter",
          "Linear weight",
          "Grade",
        ],
      },
    ],
  },
  {
    name: "Equipment",
    modules: [
      {
        slug: "assembly",
        name: "Assembly",
        icon: Boxes,
        description: "Drill string components and dimensions",
        fields: [
          "Tool",
          "Mode",
          "Length",
          "Inner diameter",
          "Outer diameter",
          "Weight",
          "Grade",
          "Bit MD",
          "Total MD",
          "Surface return MD",
          "Pipe OD",
          "Pipe ID",
          "Standpipe pressure",
          "Bit & nozzles",
        ],
      },
      {
        slug: "pumps",
        name: "Pumps",
        icon: Settings2,
        description: "Triplex pump settings, readings and loop flow",
        fields: [
          "Model",
          "Stroke length",
          "Status",
          "Liner diameter",
          "Efficiency (%)",
          "Strokes per minute",
        ],
      },
    ],
  },
  {
    name: "Fluids",
    modules: [
      {
        slug: "mud-properties",
        name: "Mud properties",
        icon: FlaskConical,
        description: "Density, viscosity and sample measurements",
        fields: [
          "Depth",
          "Flowline temperature",
          "Mud weight",
          "Funnel viscosity",
          "Dial readings",
          "Gel strength",
          "Chlorides",
        ],
      },
      {
        slug: "pits",
        name: "Pits",
        icon: Cylinder,
        description: "Surface pits, fluid readings and mud management",
        fields: [
          "Pit name",
          "Capacity",
          "Mud system",
          "Volume",
          "Mud weight",
          "Status",
          "On loop",
        ],
      },
    ],
  },
  {
    name: "Inventory",
    modules: [
      {
        slug: "inventory",
        name: "Inventory",
        icon: Warehouse,
        description: "Stock, daily movements and costs for the selected well",
        fields: [
          "Initial stock",
          "Received",
          "Used",
          "Returned",
          "Final stock",
          "Daily cost",
        ],
      },
      {
        slug: "products",
        name: "Product list",
        icon: Package,
        description: "Global catalog of materials, packages and equipment",
        fields: [
          "Product name",
          "Package",
          "Specific gravity",
          "Origin",
          "Price",
        ],
      },
    ],
  },
  {
    name: "Calculations",
    modules: [
      {
        slug: "geometry",
        name: "Geometry",
        icon: Ruler,
        description: "Hole volume and string displacement",
        fields: [
          "Hole volume",
          "Internal volume",
          "Steel displacement",
          "Closed displacement",
        ],
      },
      {
        slug: "hydraulics",
        name: "Hydraulics",
        icon: GaugeCircle,
        description: "Pressure losses, circulating density and hole cleaning",
        fields: [
          "Standpipe pressure",
          "ECD",
          "Bit hydraulics",
          "Cuttings transport",
        ],
      },
      {
        slug: "circulation",
        name: "Circulation",
        icon: Waypoints,
        description: "Flow, velocities and travel times",
        fields: [
          "Loop flow",
          "Annular velocity",
          "Bottoms up",
          "Total circulation time",
        ],
      },
      {
        slug: "rheology",
        name: "Rheology",
        icon: Activity,
        description: "Plastic viscosity and yield point",
        fields: ["600 RPM", "300 RPM", "Plastic viscosity", "Yield point"],
      },
    ],
  },
] as const satisfies readonly ModuleGroup[];

export const reportModules = moduleGroups.flatMap<
  (typeof moduleGroups)[number]["modules"][number]
>((group) => group.modules);
