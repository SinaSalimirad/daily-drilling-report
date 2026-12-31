import { units } from "@daily-drilling-report/calc";
import type { DailyReport } from "@/hooks/use-export-report";
import { packageText } from "@/lib/products";
import { type Form, number, pair } from "./form";

const bold = { bold: true };
const left = { align: "left" } as const;

function productsAndRemarks(
  form: Form,
  products: DailyReport["products"],
  pitExtra: number,
) {
  const { grid, cells, heading, text } = form;
  const start = 18;
  const end = start + 2 + Math.max(13, products.length);
  heading("PRODUCTS USED Last 24 Hrs", 515, 855, start);
  const columns = [515, 642, 686, 746, 787, 855];
  grid(columns, start + 1, start + 2);
  cells(
    ["Product Name", "Package", "Used", "Final", "Cost (€)"],
    columns,
    start + 1,
    bold,
  );
  grid(columns, start + 2, end);
  products.forEach((product, i) => {
    const row = start + 2 + i;
    text(product.name, 515, 642, row, left);
    cells(
      [packageText(product), product.used, product.final, product.cost],
      columns.slice(1),
      row,
    );
  });

  heading("SOLIDS CONTROL EQUIPMENT Hrs Used", 515, 855, end);
  const equipment = [515, 642, 723, 787, 806, 855];
  grid(equipment, end + 1, end + 12);
  cells(
    ["Type", "Model or Size", "Usage", "hr", "Cum hr"],
    equipment,
    end + 1,
    bold,
  );
  heading("DRILLING REMARKS", 515, 855, end + 12);
  grid([515, 855], end + 13, 54 + pitExtra, 1);
  grid([515, 855], 54 + pitExtra, 55 + pitExtra);
  heading("DRILLING FLUIDS REMARKS AND TREATMENT", 515, 855, 55 + pitExtra);
  grid([515, 855], 56 + pitExtra, 64 + pitExtra, 1);
  grid([515, 643, 855], 64 + pitExtra, 66 + pitExtra, 1);
  text("Formation & Lithology :", 515, 643, 64 + pitExtra, bold);
}

function accounting(form: Form, data: DailyReport) {
  const { grid, cells, heading, text } = form;
  heading("IADC / Hours", 34, 258, 61);
  grid([34, 198, 258], 62, 71);
  text("Total Hours", 34, 198, 70, { ...left, ...bold });

  heading("MUD PROPERTY SPECS", 34, 258, 71);
  const specs = [34, 135, 190, 258];
  grid(specs, 72, 76);
  cells(["Item", "Plan", "Actual"], specs, 72, bold);
  const sample = data.samples.at(-1);
  const oil = sample?.mudType === "Oil Base Mud";
  text("Mud Weight", 34, 135, 73, left);
  text("Yield Point", 34, 135, 74, left);
  text(oil ? "HTHP Fluid Loss" : "API Fluid Loss", 34, 135, 75, left);
  text(sample?.mud_weight, 190, 258, 73);
  text(number(sample?.ypLbPer100Ft2), 190, 258, 74);
  if (oil) text(sample?.hthp_fl, 190, 258, 75);
  const stock = [34, 70, 173, 207, 258];
  grid(stock, 76, 82);
  cells(["No.", "Product", "Stock", "Unit"], stock, 76, bold);

  heading("MUD VOLUME ACCOUNTING (bbl)", 258, 515, 61);
  const columns = [258, 361, 413, 464, 515];
  grid(columns, 62, 82);
  cells(["Item", "Daily", "Section", "Well"], columns, 62, bold);
  const items = [
    "Start Volume",
    "Water Added",
    "Chemical Vol.",
    "Diesel Added",
    "Received",
    "Return",
    "Built",
    "Dumped",
    "Shakers",
    "Evaporation",
    "Super Clone",
    "Trip Loss",
    "Desander & Desilter",
    "Pit Cleaning",
    "Other",
    "Formation",
    "Left in Hole",
    "Total Losses",
    "End Volume",
  ];
  items.forEach((item, index) => {
    text(item, 258, 361, 63 + index, {
      ...left,
      bold: index === 0 || index === 6 || index >= 17,
    });
  });
}

type Interval = DailyReport["intervals"][number];

// One box can cover several physical intervals. Show the range of results.
function range(
  rows: Interval[],
  key: keyof Pick<
    Interval,
    "transport" | "efficiency" | "concentration" | "slip" | "velocity"
  >,
) {
  const values = rows.map((row) => row[key]).filter((value) => value != null);
  if (!values.length) return "";
  const min = number(Math.min(...values));
  const max = number(Math.max(...values));
  return min === max ? min : `${min}–${max}`;
}

function hydraulics(form: Form, data: DailyReport) {
  const { grid, heading, text, cells } = form;
  heading("SOLIDS ANAL. (%/lb/bbl)", 515, 669, 66);
  grid([515, 612, 669], 67, 76);
  [
    "NaCl",
    "KCl",
    "Salt water S.G.",
    "Solids Avg SG",
    "Corrected Solids",
    "Bentonite",
    "Low Gravity",
    "High Gravity",
  ].forEach((value, i) => {
    text(value, 515, 612, 67 + i, left);
  });

  heading("RHEOLOGY & HYDRAULICS", 669, 855, 66);
  grid([669, 787, 855], 67, 76);
  const { bit, rheology, intervals } = data;
  const jet = bit?.jetVelocityFtSec;
  const results = [
    ["np/na", "", pair(number(rheology?.np, 4), number(rheology?.na, 4))],
    ["Kp/Ka", "", pair(number(rheology?.kp, 4), number(rheology?.ka, 4))],
    [
      "Bit Press Loss",
      "psi/ %",
      pair(number(bit?.pressureLossPsi), number(bit?.pressureDropPercent)),
    ],
    ["Bit HHP/HSI", "hp", pair(number(bit?.bitHhp), number(bit?.hsi))],
    ["hhp system", "hp", number(bit?.systemHhp)],
    [
      "IF/ IF per in²",
      "lb/ psi",
      pair(number(bit?.impactForceLbf), number(bit?.impactForcePerIn2)),
    ],
    [
      "Jet/ Slip Velocity",
      "m/min",
      pair(
        number(jet == null ? null : units.ftToM(jet * 60)),
        range(intervals, "slip"),
      ),
    ],
    [
      "Va BHA/ DP",
      "m/min",
      pair(
        range(
          intervals.filter((i) => !i.pipe),
          "velocity",
        ),
        range(
          intervals.filter((i) => i.pipe),
          "velocity",
        ),
      ),
    ],
    ["ECD @ Shoe/ TD", "PCF", pair(number(data.shoeEcd), number(data.tdEcd))],
  ];
  results.forEach(([name, unit, value], i) => {
    text(name, 669, 756, 67 + i, left);
    text(unit, 756, 787, 67 + i, { align: "right" });
    text(value, 787, 855, 67 + i);
  });

  const columns = [515, 612, 669, 726, 787, 855];
  grid(columns, 76, 82);
  cells(
    ["HOLE CLEANING", "DP in CSG", "DP in O/H", "BHA in CSG", "BHA in O/H"],
    columns,
    76,
    bold,
  );
  [
    "Cutting Trans.",
    "Transport Eff.",
    "Cutting Conc.",
    "Trans. Ratio",
    "Hole Cleaning",
  ].forEach((name, i) => {
    text(name, 515, 585, 77 + i, left);
  });
  ["m/min", "%", "%Vol", "%"].forEach((unit, i) => {
    text(unit, 585, 612, 77 + i);
  });
  for (let i = 0; i < 4; i++) {
    const pipe = i < 2;
    const open = i % 2 === 1;
    const rows = intervals.filter(
      (row) => row.pipe === pipe && row.open === open,
    );
    text(range(rows, "transport"), columns[i + 1], columns[i + 2], 77);
    text(range(rows, "efficiency"), columns[i + 1], columns[i + 2], 78);
    text(range(rows, "concentration"), columns[i + 1], columns[i + 2], 79);
  }
}

export function drawLowerSections(
  body: Form,
  form: Form,
  data: DailyReport,
  products: DailyReport["products"],
  pitExtra: number,
) {
  productsAndRemarks(body, products, pitExtra);
  accounting(form, data);
  hydraulics(form, data);
  const contacts = [34, 171, 226, 257, 377, 497];
  form.grid([34, 257, 377, 497], 82, 86, 1);
  form.cells(
    ["FLUIDS ENGR", "DATE ARR.", "DAYS", "RIG PHONE", "WAREHOUSE PHONE"],
    contacts,
    82,
    bold,
  );
  const costs = [497, 532, 612, 686, 766, 855];
  form.grid(costs, 82, 86, 3);
  form.cells(
    ["(€)", "Stock. Value", "Daily Cost", "Monthly Cost", "Cum. Cost"],
    costs,
    82,
    bold,
  );
  form.cells(
    ["", "", data.costs.daily, data.costs.monthly, data.costs.cumulative],
    costs,
    83.35,
    bold,
  );
}
