import {
  Activity,
  Aperture,
  Boxes,
  ChartSpline,
  Cylinder,
  Database,
  Droplets,
  FlaskConical,
  Gauge,
  GaugeCircle,
  Layers,
  ListChecks,
  Ruler,
  Settings2,
  Waves,
  Waypoints,
} from "lucide-react";

import type { ModuleGroup } from "./_types/report-module";
import { DrillStringIcon } from "./drill-string-icon";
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
        fields: ["Tool", "Mode", "Length", "Inner diameter", "Outer diameter"],
      },
      {
        slug: "drill-string",
        name: "Drill string",
        icon: DrillStringIcon,
        description: "Operating depths, drill pipe and submerged intervals",
        fields: [
          "Bit MD",
          "Total MD",
          "Surface return MD",
          "Pipe OD",
          "Pipe ID",
          "Standpipe pressure",
        ],
      },
      {
        slug: "bit",
        name: "Bit & nozzles",
        icon: Aperture,
        description: "Nominal diameter, discharge coefficient and flow area",
        fields: [
          "Bit type",
          "Diameter",
          "Discharge coefficient",
          "Known TFA",
          "Nozzle groups",
        ],
      },
      {
        slug: "pumps",
        name: "Pumps",
        icon: Settings2,
        description: "Pump models and stroke lengths",
        fields: ["Model", "Stroke length"],
      },
      {
        slug: "pump-readings",
        name: "Pump readings",
        icon: Gauge,
        description: "Liner size, efficiency and speed",
        fields: [
          "Pump",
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
        slug: "mud",
        name: "Mud",
        icon: Droplets,
        description: "Drilling fluids assigned to a well",
        fields: ["Well", "Mud type"],
      },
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
        description: "Surface pits and storage capacity",
        fields: ["Pit name", "Capacity"],
      },
      {
        slug: "pit-readings",
        name: "Pit readings",
        icon: Waves,
        description: "Volume, mud weight and loop status",
        fields: ["Pit", "Volume", "Mud weight", "Status", "On loop"],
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
        slug: "inventory",
        name: "Inventory",
        icon: ChartSpline,
        description: "Active, reserve and circulating volumes",
        fields: [
          "Capacity",
          "Occupied volume",
          "Free capacity",
          "Active volume",
          "Reserve volume",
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
