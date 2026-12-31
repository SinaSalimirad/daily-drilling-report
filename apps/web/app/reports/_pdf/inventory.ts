import type { DailyReport } from "@/hooks/use-export-report";
import { packageText } from "@/lib/products";
import type { Form } from "./form";

export function drawInventory(
  form: Form,
  data: DailyReport,
  start: number,
  capacity: number,
) {
  const { cells, grid, text, heading } = form;
  const columns = [
    34, 56, 188, 255, 309, 354, 393, 432, 471, 518, 558, 598, 638, 678, 718,
    769, 855,
  ];
  const bold = { bold: true };
  heading("PRODUCT INVENTORY", 34, 855, 9);
  const groups = [34, 309, 354, 471, 518, 598, 718, 769, 855];
  grid(groups, 10, 11);
  cells(
    [
      "Product",
      "Stock",
      "Daily",
      "Section",
      "Monthly",
      "Cumulative",
      "Stock",
      "Cost",
    ],
    groups,
    10,
    bold,
  );
  grid(columns, 11, 12);
  cells(
    [
      "No.",
      "Name",
      "Package",
      "Price (€)",
      "Initial",
      "Rec.",
      "Used",
      "Return",
      "Used",
      "Rec.",
      "Used",
      "Rec.",
      "Used",
      "Return",
      "Final",
      "Daily (€)",
    ],
    columns,
    11,
    bold,
  );
  grid(columns, 12, 80, capacity);
  data.inventory.slice(start, start + capacity).forEach((row, index) => {
    const height = (80 - 12) / capacity;
    const y = 12 + index * height;
    text(row.product.name, columns[1], columns[2], y, {
      height,
      align: "left",
    });
    cells(
      [
        start + index + 1,
        "",
        packageText(row.product),
        row.unit_price,
        row.initial,
        row.received,
        row.used,
        row.returned,
        row.section_used,
        row.monthly_received,
        row.monthly_used,
        row.cumulative_received,
        row.cumulative_used,
        row.cumulative_returned,
        row.final_stock,
        row.daily_cost,
      ],
      columns,
      y,
      { height },
    );
  });
  text(
    "Amounts are in euros. Totals are blank if a required price is missing.",
    34,
    855,
    80,
    { height: 2, align: "left" },
  );
  const footer = [34, 239, 444, 649, 855];
  grid(footer, 82, 86, 2);
  cells(
    ["Daily cost", "Section cost", "Monthly cost", "Cumulative cost"],
    footer,
    82,
    { ...bold, height: 2 },
  );
  cells(
    [
      data.costs.daily,
      data.costs.section,
      data.costs.monthly,
      data.costs.cumulative,
    ],
    footer,
    84,
    { height: 2 },
  );
}
