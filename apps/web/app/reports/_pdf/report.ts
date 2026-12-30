import { label } from "@/app/wellbore/_lib/grid";
import type { DailyReport } from "@/hooks/use-export-report";
import { toolName } from "@/lib/equipment";
import { type Cell, createForm, type Form, number, pair } from "./form";
import { drawLowerSections } from "./lower-sections";

const bold = { bold: true };
const left = { align: "left" } as const;

function sectionSize(size: number | null) {
  if (size == null || Number.isInteger(size)) return size;
  const whole = Math.floor(size);
  for (const denominator of [2, 4, 8, 16, 32]) {
    const numerator = (size - whole) * denominator;
    if (Number.isInteger(numerator))
      return `${whole || ""} ${numerator}/${denominator}`;
  }
  return size;
}

function header(form: Form, data: DailyReport, page: number, pages: number) {
  const { text, line, grid } = form;
  text("DAILY DRILLING FLUIDS REPORT No.", 270, 630, 0.3, {
    bold: true,
    size: 11.5,
    height: 2,
  });
  text(data.reportNo, 630, 702, 0.3, { bold: true, size: 13, height: 2 });
  text("Section :", 616, 687, 2.7, { ...bold, align: "right" });
  text(sectionSize(data.section), 690, 765, 2.7, { ...bold, ...left });
  if (pages > 1) text(`Page ${page + 1} of ${pages}`, 114, 238, 1, bold);
  grid([34, 309, 531, 855], 4, 9);
  const items = [
    ["Operator", "Well Name", "Contractor", "Operator Rep.", "Contractor Rep."],
    ["Field / Country", "Rig Name", "Well Designation", "", "Well Status"],
    [
      "Mud Type",
      "Date",
      "Spud Date",
      "Bit Depth / TD / TVD (m)",
      "Present Activity",
    ],
  ];
  const columns = [34, 309, 531];
  const ends = [186, 426, 690];
  items.forEach((group, i) => {
    group.forEach((name, j) => {
      if (name)
        text(`${name} :`, columns[i], ends[i], 4 + j, {
          ...bold,
          align: "right",
        });
    });
  });
  text(data.well, 188, 309, 5, left);
  text(data.mudType, 692, 855, 4, left);
  text(data.date.split("-").reverse().join("/"), 692, 855, 5, left);
  if (data.bitDepth != null || data.totalDepth != null)
    text(
      `${number(data.bitDepth)} / ${number(data.totalDepth)} /`,
      692,
      855,
      7,
      left,
    );

  const top = 4 - 60 / (173 / 14);
  line(34, top, 855, top, 1.3);
  line(34, top, 34, 86, 1.7);
  line(855, top, 855, 86, 1.7);
  line(34, 86, 855, 86, 1.7);
  for (const row of [4, 9, 18, 82]) line(34, row, 855, row, 1.2);
  line(515, 18, 515, 82, 1.55);
}

function equipment(
  form: Form,
  data: DailyReport,
  parts: string[],
  profile: string[],
) {
  const { grid, text, heading, cells } = form;
  function list(title: string, start: number, end: number, values: string[]) {
    heading(title, start, end, 9);
    const count = Math.max(8, values.length);
    grid([start, end], 10, 18, count);
    values.forEach((value, i) => {
      text(value, start, end, 10 + (i * 8) / count, {
        ...left,
        height: 8 / count,
      });
    });
  }
  list("DRILLING ASSEMBLY", 34, 258, parts);
  list("WELL PROFILE", 258, 429, profile);
  heading("MUD VOLUME (bbl)", 429, 583, 9);
  grid([429, 583], 10, 18, 4);
  const { hole, string, annulus, belowBit, active, reserve, other, tcv } =
    data.volumes;
  const columns = [429, 480, 532, 583];
  cells(["Hole", "String", "Annulus"], columns, 10);
  cells([number(hole, 0), number(string, 1), number(annulus, 0)], columns, 11);
  cells(["Below Bit", "Fluid not mud"], [429, 498, 583], 12);
  cells([number(belowBit, 0), number(other, 0)], [429, 498, 583], 13);
  cells(["Act. Vol.", "Res. Vol.", "TCV"], columns, 14);
  cells([number(active, 0), number(reserve, 0), number(tcv, 0)], columns, 15);
  text("Daily Drilled (m)/ Volume (bbl)", 429, 583, 16);
}

function pumpInformation(
  form: Form,
  data: DailyReport,
  pumps: DailyReport["pumps"],
  offset: number,
) {
  const { grid, heading, text, cells } = form;
  heading("PUMP INFORMATION", 583, 855, 9);
  const count = Math.max(3, pumps.length);
  const height = 6 / count;
  grid([583, 612, 855], 10, 16, count);
  pumps.forEach((pump, i) => {
    const row = 10 + i * height;
    text(`# ${offset + i + 1}`, 583, 612, row, { bold: true, height });
    const spec =
      pump.liner == null
        ? `Stroke ${pump.stroke} in`
        : `${pump.liner} x ${pump.stroke} in - ${pump.efficiency}%`;
    const output = pump.delivered?.toFixed(3);
    if (count === 3) {
      text(pump.model, 614, 754, row, { ...bold, ...left });
      text(spec, 614, 754, row + 1);
      cells(["SPM", pump.spm], [754, 808, 855], row);
      cells(["Gal/Strk", output], [754, 808, 855], row + 1);
    } else {
      cells(
        [
          pump.model,
          spec,
          `SPM  ${pump.spm ?? ""}`,
          `Gal/Strk  ${output ?? ""}`,
        ],
        [612, 680, 763, 802, 855],
        row,
        { height },
      );
    }
  });
  grid([583, 855], 16, 18);
  cells(
    ["Flowrate", number(data.flow), "GPM", "SPP (psi)", data.pressure],
    [583, 634, 692, 732, 792, 855],
    16,
  );
  cells(
    [
      "B'Up",
      pair(number(data.bottomsUp, 1), number(data.strokes, 0)),
      "min / Strk",
      "TCT",
      data.cycle == null ? "" : `${number(data.cycle, 1)} min`,
    ],
    [583, 622, 702, 758, 795, 855],
    17,
  );
}

function mudProperties(form: Form, samples: DailyReport["samples"]) {
  const { grid, heading, text } = form;
  heading("MUD PROPERTIES", 34, 515, 18);
  const count = Math.max(3, samples.length);
  const boundaries = Array.from(
    { length: count + 1 },
    (_, i) => 258 + (257 * i) / count,
  );
  grid([34, ...boundaries], 19, 52);
  const labels = [
    ["Sample from"],
    ["Time"],
    ["FlowLine Temp", "°F"],
    ["Depth / TVD", "m"],
    ["Mud Weight / Temp", "PCF / °F"],
    ["Funnel Viscosity", "sec / qt"],
    ["Rheology Temp", "°F"],
    ["R600 / R300"],
    ["R200 / R100"],
    ["R6 / R3"],
    ["PV", "cP"],
    ["YP", "lb/100ft²"],
    ["10s / 10m / 30m", "Gel lb/100ft²"],
    ["API Fluid Loss", "cc/30min"],
    ["HTHP Fluid Loss / Press", "cc/30min - psi"],
    ["Cake API / HTHP", '1/32"'],
    ["Oil / Water", "%Vol"],
    ["Solids", "%Vol"],
    ["Sand", "%Vol"],
    ["MBT", "lb/bbl"],
    ["pH / Temp", "°F"],
    ["Alkal Mud (Pm)", "ml"],
    ["Pf / Mf"],
    ["Chlorides", "mg/L"],
    ["NaCl", "%Wt / lb/bbl"],
    ["Total Hardness / Calcium", "mg/L"],
    ["PV / YP", "cP, gr/100cm²"],
    ["10s / 10m / 30m", "Gel gr/100cm²"],
    ["KCl", "%Wt / lb/bbl"],
    ["Glycol (CPG)", "%Vol"],
  ];
  if (samples.some((s) => s.electrical_stability != null || s.pom != null))
    labels.push(["Electrical stability", "V"], ["POM"]);
  labels.forEach(([name, unit], i) => {
    text(name, 34, 180, 19 + i, { ...left, bold: i === 0 });
    text(unit, 180, 258, 19 + i, { align: "right" });
  });
  samples.forEach((s, i) => {
    const values: Record<number, Cell> = {
      19: s.mudType,
      21: s.flowline_temp,
      22: s.depth,
      23: s.mud_weight,
      24: s.funnel_vis,
      26: pair(s.rpm_600, s.rpm_300),
      27: pair(null, s.rpm_100),
      28: pair(s.rpm_6, s.rpm_3),
      29: number(s.pvCp),
      30: number(s.ypLbPer100Ft2),
      31: pair(s.gel_10_sec, s.gel_10_min),
      33: s.hthp_fl,
      42: s.chlorides,
      44: s.total_hardness,
      49: s.electrical_stability,
      50: s.pom,
    };
    for (const [row, value] of Object.entries(values))
      text(value, boundaries[i], boundaries[i + 1], Number(row));
  });
}

function surface(form: Form, pits: DailyReport["pits"]) {
  const { heading, grid, cells, text } = form;
  heading("SURFACE VOLUME INFORMATION", 34, 515, 52);
  const count = Math.max(7, Math.ceil(pits.length / 2));
  const status = { active: "Act", reserved: "Res", "not mud": "Other" };
  for (const [i, columns] of [
    [0, [34, 135, 190, 224, 293]],
    [1, [293, 377, 414, 447, 515]],
  ] as const) {
    grid(columns, 53, 54);
    grid(columns, 54, 61, count);
    cells(["Tanks / Status", "MW", "Vol.", "Mud Type"], columns, 53, bold);
    const height = 7 / count;
    pits.slice(i * count, (i + 1) * count).forEach((pit, j) => {
      const row = 54 + j * height;
      text(pit.name, columns[0], columns[1] - 27, row, { ...left, height });
      text(pit.status && status[pit.status], columns[1] - 27, columns[1], row, {
        height,
        size: 5.7,
      });
      cells([pit.weight, pit.volume, pit.mud], columns.slice(1), row, {
        height,
      });
    });
  }
}

export async function renderReport(data: DailyReport) {
  const pdf = await createForm();
  const parts = data.parts.map((p) =>
    [`${number(p.length)} m,`, `${p.diameter} in`, toolName(p.tool), p.name]
      .filter(Boolean)
      .join(" "),
  );
  const bit = data.bitSetup;
  if (bit) {
    const tfa = bit.tfa == null ? "" : `, TFA: ${number(bit.tfa, 4)} in²`;
    parts.push(`Bit ${bit.type ?? ""} ${bit.diameter} in${tfa}`);
    if (bit.nozzles.length) {
      const groups = bit.nozzles.map((n) => `${n.count} x ${n.size}/32`);
      parts.push(`Nozzles: ${groups.join(", ")} in`);
    }
  }
  const profile = data.profile.map((p) =>
    [
      label(p.type),
      p.diameter != null && `${p.diameter} in`,
      p.depth != null && `@ ${number(p.depth)} m`,
    ]
      .filter(Boolean)
      .join(" "),
  );

  // Compress within each panel first. Continue on another DMR sheet before
  // rows or sample columns get too small to read.
  const limit = {
    parts: 12,
    profile: 12,
    pumps: 6,
    samples: 6,
    pits: 20,
    products: 18,
  };
  const pages = Math.ceil(
    Math.max(
      1,
      parts.length / limit.parts,
      profile.length / limit.profile,
      data.pumps.length / limit.pumps,
      data.samples.length / limit.samples,
      data.pits.length / limit.pits,
      data.products.length / limit.products,
    ),
  );
  for (let page = 0; page < pages; page++) {
    function batch<T>(items: T[], size: number) {
      return items.slice(page * size, (page + 1) * size);
    }
    const form = pdf.addPage();
    header(form, data, page, pages);
    equipment(
      form,
      data,
      batch(parts, limit.parts),
      batch(profile, limit.profile),
    );
    pumpInformation(
      form,
      data,
      batch(data.pumps, limit.pumps),
      page * limit.pumps,
    );
    mudProperties(form, batch(data.samples, limit.samples));
    surface(form, batch(data.pits, limit.pits));
    drawLowerSections(form, data, batch(data.products, limit.products));
  }
  return pdf.save();
}
