import type { Transaction } from "../src/client";
import * as schema from "../src/schema";

// Stable IDs make repeat runs independent of edits to well names.
export const wells = [
  {
    id: "dd000001-15ce-4270-8ff0-6230baea51f1",
    name: "Demo 01 · Drilling",
    total: 8500,
    bit: 8500,
    weight: 87,
    speed: 107,
    pressure: 3200,
  },
  {
    id: "dd000002-15ce-4270-8ff0-6230baea51f2",
    name: "Demo 02 · Circulating",
    total: 10350,
    bit: 9700,
    weight: 94,
    speed: 82,
    pressure: 2700,
  },
  {
    id: "dd000003-15ce-4270-8ff0-6230baea51f3",
    name: "Demo 03 · Setup",
    total: 7100,
    bit: 7100,
    weight: 78,
    speed: null,
    pressure: null,
  },
] as const;
export type DemoWell = (typeof wells)[number];

function operating(w: DemoWell) {
  return {
    start: "0",
    bit: String(w.bit),
    total: String(w.total),
    od: "5",
    bore: "4.276",
    pressure: String(w.pressure ?? ""),
  };
}

export async function geometry(tx: Transaction, w: DemoWell) {
  const well_id = w.id;
  const shoe = 6200;
  const planId = crypto.randomUUID();
  await tx.insert(schema.plannedWellbore).values({
    id: planId,
    section_size: 14.75,
    casing_size: 10.75,
    section_td: 6250,
  });
  await tx.insert(schema.wellbore).values([
    {
      well_id,
      sort_order: 1,
      section_type: "surface_casing",
      top_md: 0,
      bottom_md: 1500,
      outer_diameter: 13.375,
      inner_diameter: 12.415,
      grade: "K-55",
      linear_weight: 68,
    },
    {
      well_id,
      sort_order: 2,
      section_type: "intermediate_casing",
      top_md: 1500,
      bottom_md: shoe,
      outer_diameter: 10.75,
      inner_diameter: 10.05,
      grade: "N-80",
      linear_weight: 40.5,
      planned_wellbore_id: planId,
    },
    {
      well_id,
      sort_order: 3,
      section_type: "open_hole",
      top_md: shoe,
      bottom_md: w.total,
      inner_diameter: 8.5,
    },
  ]);
  const grid_id = crypto.randomUUID();
  await tx
    .insert(schema.assemblyGrid)
    .values({ id: grid_id, well_id, operating: operating(w) });
  const assembly_id = crypto.randomUUID();
  await tx.insert(schema.assembly).values([
    {
      grid_id,
      tool: "heavy_weight_drill_pipe",
      sort_order: 1,
      length: 690,
      outer_diameter: 5,
      inner_diameter: 3,
    },
    {
      grid_id,
      id: assembly_id,
      tool: "drill_collar",
      mode: "detailed",
      sort_order: 2,
    },
    {
      grid_id,
      tool: "mud_motor",
      sort_order: 3,
      length: 25,
      outer_diameter: 6.75,
      inner_diameter: 3,
    },
  ]);
  await tx.insert(schema.assemblySection).values([
    {
      assembly_id,
      sort_order: 1,
      name: "Standard collar",
      length: 390,
      outer_diameter: 6.5,
      inner_diameter: 2.875,
    },
    {
      assembly_id,
      sort_order: 2,
      name: "Non-magnetic collar",
      length: 95,
      outer_diameter: 6.75,
      inner_diameter: 2.75,
    },
  ]);
  const bit_id = crypto.randomUUID();
  await tx.insert(schema.bit).values({
    id: bit_id,
    grid_id,
    diameter_in: 8.5,
    bit_type: "PDC",
    discharge_coefficient: 0.95,
    known_tfa_in2: w.bit < w.total ? 0.62 : null,
  });
  await tx.insert(schema.nozzle).values([
    { bit_id, sort_order: 1, size: 14, count: 2 },
    { bit_id, sort_order: 2, size: 18, count: 1 },
  ]);
  if (w.speed !== null)
    await tx.insert(schema.hydraulics).values({
      well_id,
      rop_ft_hr: w.bit === w.total ? 65 : 0,
      motor_loss_psi: 360,
      downhole_tools_loss_psi: 90,
      surface_equipment_loss_psi: 145,
      cutting_diameter_in: 0.1,
      cutting_thickness_in: 0.06,
      cutting_specific_gravity: 2.6,
    });
}

export async function pumps(tx: Transaction, w: DemoWell) {
  const well_id = w.id;
  const first = crypto.randomUUID(),
    second = crypto.randomUUID();
  await tx.insert(schema.pump).values([
    {
      well_id,
      id: first,
      sort_order: 1,
      model: "F-1600",
      stroke_length: 12,
      routed: w.speed === null ? null : true,
    },
    {
      well_id,
      id: second,
      sort_order: 2,
      model: "14-P-220",
      stroke_length: 14,
      routed: false,
    },
  ]);
  if (w.speed !== null)
    await tx.insert(schema.pumpReading).values([
      {
        well_id,
        pump_id: first,
        liner_diameter: 6.5,
        efficiency_percent: 95,
        spm: w.speed,
      },
      {
        well_id,
        pump_id: second,
        liner_diameter: 6,
        efficiency_percent: 96,
        spm: 0,
      },
    ]);
}

export async function fluids(tx: Transaction, w: DemoWell) {
  const well_id = w.id;
  const active = crypto.randomUUID(),
    reserve = crypto.randomUUID();
  await tx.insert(schema.mud).values([
    { well_id, id: active, sort_order: 1, mud_type: "KCl/Salt Mud" },
    { well_id, id: reserve, sort_order: 2, mud_type: "Bentonite Mud" },
  ]);
  const sample = {
    well_id,
    mud_id: active,
    depth: Number((w.bit * 0.3048).toFixed(2)),
    flowline_temp: 115,
    mud_weight: w.weight,
    funnel_vis: 52,
    rpm_600: 64,
    rpm_300: 38,
    rpm_100: 14,
    rpm_6: 4,
    rpm_3: 2,
    gel_10_sec: 5,
    gel_10_min: 9,
    hthp_fl: 8.5,
    chlorides: 42000,
    total_hardness: 460,
    electrical_stability: null,
    pom: 0.3,
  };
  await tx.insert(schema.mudProperty).values([
    {
      ...sample,
      sort_order: 1,
      depth: 1850,
      flowline_temp: 102,
      rpm_600: 60,
      rpm_300: 35,
    },
    { ...sample, sort_order: 2, selected_for_hydraulics: w.speed !== null },
    {
      well_id,
      mud_id: reserve,
      sort_order: 1,
      mud_weight: 69,
      funnel_vis: 46,
      rpm_600: 49,
      rpm_300: 29,
      rpm_100: 12,
      rpm_3: 3,
    },
  ]);
  const suction = crypto.randomUUID(),
    shaker = crypto.randomUUID(),
    storage = crypto.randomUUID(),
    water = crypto.randomUUID();
  await tx.insert(schema.pit).values([
    { well_id, id: suction, name: "Suction pit", sort_order: 1, capacity: 220 },
    { well_id, id: shaker, name: "Shaker pit", sort_order: 2, capacity: 180 },
    {
      well_id,
      id: storage,
      name: "Reserve tank",
      sort_order: 3,
      capacity: 350,
    },
    { well_id, id: water, name: "Water tank", sort_order: 4, capacity: 200 },
  ]);
  if (w.speed === null) return;
  await tx.insert(schema.pitReading).values([
    {
      well_id,
      pit_id: suction,
      status: "active",
      volume: 185,
      mud_id: active,
      mud_weight: w.weight,
      is_onloop: true,
    },
    {
      well_id,
      pit_id: shaker,
      status: "active",
      volume: 135,
      mud_id: active,
      mud_weight: w.weight,
      is_onloop: true,
    },
    {
      well_id,
      pit_id: storage,
      status: "reserved",
      volume: 260,
      mud_id: reserve,
      mud_weight: 69,
      is_onloop: false,
    },
    {
      well_id,
      pit_id: water,
      status: "not mud",
      volume: 110,
      mud_weight: 62.4,
      is_onloop: false,
    },
  ]);
}
