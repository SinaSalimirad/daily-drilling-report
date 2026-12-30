import type { Transaction } from "../src/client";
import * as schema from "../src/schema";

const pipe5 = {
  outer_diameter: 5,
  inner_diameter: 4.276,
  weight: "19.5",
  grade: "S-135",
};
const pipe4Half = {
  outer_diameter: 4.5,
  inner_diameter: 3.826,
  weight: "16.6",
  grade: "S-135",
};

// Keep the same well IDs across resets for the web app’s well selector.
export const wells = [
  {
    id: "dd000001-15ce-4270-8ff0-6230baea51f1",
    name: "Demo 01 · Drilling",
    total: 8500,
    bit: 8500,
    // Seven pipe runs plus the thirteen tools below exercise the 20-row DMR.
    pipes: [1200, 1150, 1100, 1050, 1000, 900, 777].map((length) => ({
      ...pipe5,
      length,
    })),
    weight: 87,
    speed: 107,
    pressure: 3200,
  },
  {
    id: "dd000002-15ce-4270-8ff0-6230baea51f2",
    name: "Demo 02 · Circulating",
    total: 10350,
    bit: 9700,
    pipes: [
      { ...pipe5, length: 5377 },
      { ...pipe4Half, length: 3000 },
    ],
    weight: 94,
    speed: 82,
    pressure: 2700,
  },
  {
    id: "dd000003-15ce-4270-8ff0-6230baea51f3",
    name: "Demo 03 · Setup",
    total: 7100,
    bit: 7100,
    pipes: [{ ...pipe5, length: 5777 }],
    weight: 78,
    speed: null,
    pressure: null,
  },
] as const;
export type DemoWell = (typeof wells)[number];

async function wellbore(tx: Transaction, w: DemoWell) {
  // Type, bottom MD, planned TD, hole size, casing OD, bore ID, weight, grade.
  const sections = [
    ["conductor", 400, 400, 36, 30, 28, 310, "B"],
    ["surface_casing", 1500, 1550, 26, 20, 18.73, 133, "K-55"],
    ["intermediate_casing", 3000, 2950, 17.5, 16, 15.01, 84, "N-80"],
    ["intermediate_liner", 4200, 4250, 14.75, 13.375, 12.415, 68, "N-80"],
    ["production_casing", 5300, 5300, 12.25, 11.75, 10.88, 54, "P-110"],
    ["production_liner", 6200, 6250, 10.625, 9.625, 8.835, 40, "P-110"],
    ["open_hole", w.total, w.total + 100, 8.5, null, 8.5, null, null],
  ] as const;
  const plans = sections.map(([, , section_td, section_size, casing_size]) => ({
    id: crypto.randomUUID(),
    section_td,
    section_size,
    casing_size,
  }));
  await tx.insert(schema.plannedWellbore).values(plans);
  await tx.insert(schema.wellbore).values(
    sections.map(
      (
        [
          section_type,
          bottom_md,
          ,
          ,
          outer_diameter,
          inner_diameter,
          linear_weight,
          grade,
        ],
        i,
      ) => ({
        well_id: w.id,
        sort_order: i + 1,
        section_type,
        top_md: i === 0 ? 0 : sections[i - 1][1],
        bottom_md,
        outer_diameter,
        inner_diameter,
        linear_weight,
        grade,
        planned_wellbore_id: plans[i].id,
      }),
    ),
  );
}

export async function geometry(tx: Transaction, w: DemoWell) {
  await wellbore(tx, w);
  const well_id = w.id;
  const grid_id = crypto.randomUUID();
  // Surface to bit. Keep every SVG visible in the first well, with detailed
  // collars in the other wells to exercise component editing.
  const collar = [
    {
      name: "Standard collar",
      length: 390,
      outer_diameter: 6.5,
      inner_diameter: 2.875,
    },
    {
      name: "Non-magnetic collar",
      length: 95,
      outer_diameter: 6.75,
      inner_diameter: 2.75,
    },
  ];
  const collarLength = collar.reduce((sum, c) => sum + c.length, 0);
  // Tool, length (ft), OD and ID (in).
  const lower = [
    ["heavy_weight_drill_pipe", 690, 5, 3],
    ["drill_collar", collarLength, 6.5, 2.875],
    ["crossover_sub", 3, 6.5, 2.75],
    ["drilling_jar", 32, 6.5, 2.75],
    ["mwd", 27, 6.75, 2.5],
    ["lwd", 35, 6.75, 2.5],
    ["stabilizer", 6, 8.25, 2.75],
    ["reamer", 8, 8.375, 2.5],
    ["mud_motor", 25, 6.75, 3],
    ["float_sub", 3, 6.5, 2.25],
    ["other", 5, 6.25, 2.5],
    ["bit_sub", 3, 6.5, 2.25],
    ["drill_bit", 1, 8.5, 2],
  ] as const;
  const lengthFt =
    w.pipes.reduce((sum, p) => sum + p.length, 0) +
    lower.reduce((sum, [, length]) => sum + length, 0);
  if (lengthFt !== w.bit)
    throw Error(
      `${w.name}: string length ${lengthFt} ft differs from Bit MD ${w.bit} ft.`,
    );

  const pipes = w.pipes.map((pipe) => ({ ...pipe, id: crypto.randomUUID() }));
  await tx.insert(schema.assemblyGrid).values({
    id: grid_id,
    well_id,
    operating: {
      start: "0",
      bit: String(w.bit),
      total: String(w.total),
      pressure: String(w.pressure ?? ""),
      // All pipe geometry is defined by the ordered tool rows.
      od: "",
      bore: "",
      specs: Object.fromEntries(
        pipes.map(({ id, weight, grade }) => [id, { weight, grade }]),
      ),
    },
  });
  const assembly_id = crypto.randomUUID();
  const detailed = w.id !== wells[0].id;
  await tx.insert(schema.assembly).values([
    ...pipes.map(({ id, length, outer_diameter, inner_diameter }, i) => ({
      id,
      grid_id,
      sort_order: i + 1,
      tool: "drill_pipe" as const,
      length,
      outer_diameter,
      inner_diameter,
    })),
    ...lower.map(([tool, length, outer_diameter, inner_diameter], i) => {
      const base = { grid_id, sort_order: pipes.length + i + 1, tool };
      return detailed && tool === "drill_collar"
        ? { ...base, id: assembly_id, mode: "detailed" as const }
        : { ...base, length, outer_diameter, inner_diameter };
    }),
  ]);
  if (detailed)
    await tx
      .insert(schema.assemblySection)
      .values(collar.map((c, i) => ({ ...c, assembly_id, sort_order: i + 1 })));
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
      routed: w.speed !== null,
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
    ...(w.id === wells[0].id
      ? [
          {
            ...sample,
            sort_order: 2,
            depth: 2300,
            flowline_temp: 109,
            rpm_600: 62,
            rpm_300: 37,
          },
        ]
      : []),
    {
      ...sample,
      sort_order: w.id === wells[0].id ? 3 : 2,
      selected_for_hydraulics: w.speed !== null,
    },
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

export async function chemicals(tx: Transaction, well_id: string) {
  const stock = [
    { name: "Barite", size: 1.5, unit: "mt", initial: 164, used: 2 },
    { name: "Lime", size: 25, unit: "kg", initial: 98, used: 1 },
    {
      name: "Sodium Chloride (Salt)",
      size: 1,
      unit: "mt",
      initial: 56,
      used: 4,
    },
    { name: "Xanthan Gum", size: 25, unit: "kg", initial: 40, used: 0 },
  ] as const;
  for (const { name, size, unit, initial, used } of stock) {
    const [item] = await tx
      .insert(schema.product)
      .values({ name, size, unit })
      .returning({ id: schema.product.id });
    await tx
      .insert(schema.inventory)
      .values({ well_id, product_id: item.id, initial, used });
  }
}
