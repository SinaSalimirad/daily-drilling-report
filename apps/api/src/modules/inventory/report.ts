import {
  finalStock,
  inventoryCosts,
  type Movement,
  packageKey,
  stockValues,
  totalsFor,
} from "@daily-drilling-report/calc";
import type { inventoryRepository } from "@daily-drilling-report/db";
import {
  inventoryItem,
  type SnapshotDocument,
  wellboreResponseSchema,
} from "@daily-drilling-report/validations";
export type Item = SnapshotDocument["inventory"][number];
type Section = Pick<
  SnapshotDocument["wellbores"][number],
  "sort_order" | "section_type" | "top_md" | "source_id"
>;

function activeSection(sections: Section[]) {
  // As in the DMR, the last hole section is active. Its copied UUID and
  // bottom depth can change from day to day as drilling advances.
  return sections.toSorted((a, b) => a.sort_order - b.sort_order).at(-1);
}
function legacySection(last: Section | undefined) {
  // Legacy snapshots only have the copied section's geometry.
  return last
    ? JSON.stringify([last.sort_order, last.section_type, last.top_md])
    : "";
}

export type History = Awaited<ReturnType<typeof inventoryRepository.history>>;
export const priorItems = inventoryItem.array();
const priorSections = wellboreResponseSchema.array();

export function inventoryRows(
  inventory: Item[],
  wellbores: Section[],
  date: string,
  history: History,
) {
  const active = activeSection(wellbores);
  const currentSection = active?.source_id ?? legacySection(active);
  function sectionKey(prior: Section | undefined) {
    if (active?.source_id && prior?.source_id) return prior.source_id;
    const key = legacySection(prior);
    return key === legacySection(active) ? currentSection : key;
  }
  const byPackage = new Map(
    inventory.map((row) => [packageKey(row.product), row]),
  );
  const movements = new Map<string, Movement[]>();
  const previous = new Map<string, number>();
  const days = history
    .filter((report) => report.date < date)
    .map((report) => ({
      date: report.date,
      section: sectionKey(activeSection(priorSections.parse(report.wellbores))),
      rows: priorItems.parse(report.inventory),
    }));
  for (const report of days) {
    const sectionId = report.section;
    for (const row of report.rows) {
      const match = byPackage.get(packageKey(row.product));
      const key =
        match && !match.product_id
          ? packageKey(row.product)
          : (row.product_id ?? match?.product_id ?? packageKey(row.product));
      const list = movements.get(key) ?? [];
      list.push({
        productId: key,
        reportDate: report.date,
        sectionId,
        received: row.received,
        used: row.used,
        returned: row.returned,
      });
      movements.set(key, list);
      if (!previous.has(key)) previous.set(key, finalStock(row));
    }
  }
  const rows = inventory
    .map((row) => {
      const productId = row.product_id ?? packageKey(row.product);
      const target = { productId, reportDate: date, sectionId: currentSection };
      const today = {
        ...target,
        received: row.received,
        used: row.used,
        returned: row.returned,
      };
      return {
        ...row,
        ...stockValues(row),
        previous_stock: previous.get(productId) ?? null,
        ...totalsFor([...(movements.get(productId) ?? []), today], target),
      };
    })
    .sort(
      (a, b) =>
        a.product.name.localeCompare(b.product.name) ||
        a.id.localeCompare(b.id),
    );
  days.push({ date, section: currentSection, rows: inventory });
  return { rows, costs: inventoryCosts(days, date, currentSection) };
}
