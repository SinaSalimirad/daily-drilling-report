// The numbers of the inventory sheet. They are computed here, never stored, so they cannot
// disagree with the movements. Everything is per well: a product moves in and out of one rig.

/** One day of one product, as stored in `inventory`. */
export type Movement = {
  productId: string;
  reportDate: string; // YYYY-MM-DD
  sectionId: string;
  received: number;
  used: number;
  returned: number;
};

export type Totals = {
  section_used: number;
  monthly_received: number;
  monthly_used: number;
  cumulative_received: number;
  cumulative_used: number;
  cumulative_returned: number;
};

const sum = (movements: Movement[], pick: (m: Movement) => number) =>
  movements.reduce((total, movement) => total + pick(movement), 0);

/**
 * Totals of one product up to the report being shown. `history` holds the movements of the
 * well, so it is filtered here: only this product, and only days up to and including `date`.
 */
export function totalsFor(
  history: Movement[],
  target: { productId: string; reportDate: string; sectionId: string },
): Totals {
  const upToToday = history.filter(
    (m) =>
      m.productId === target.productId && m.reportDate <= target.reportDate,
  );
  // "2026-03-14" and "2026-03-01" share the month "2026-03".
  const month = target.reportDate.slice(0, 7);
  const thisMonth = upToToday.filter((m) => m.reportDate.startsWith(month));
  const thisSection = upToToday.filter((m) => m.sectionId === target.sectionId);

  return {
    section_used: sum(thisSection, (m) => m.used),
    monthly_received: sum(thisMonth, (m) => m.received),
    monthly_used: sum(thisMonth, (m) => m.used),
    cumulative_received: sum(upToToday, (m) => m.received),
    cumulative_used: sum(upToToday, (m) => m.used),
    cumulative_returned: sum(upToToday, (m) => m.returned),
  };
}

export const finalStock = (m: {
  initial: number;
  received: number;
  used: number;
  returned: number;
}) => m.initial + m.received - m.used - m.returned;

type CostInput = {
  price: number | null;
  kind: "bulk" | "dimensional" | "equipment";
  length_m: number | null;
  width_m: number | null;
  used: number;
  final_stock: number;
};

/**
 * The cost of one day. The price is per package for bulk products and per m² for dimensional
 * ones (a used item is length x width m²). Equipment is paid per day for each unit on site.
 * `null` while the catalog has no price for the product.
 */
export function dailyCost(input: CostInput): number | null {
  if (input.price === null) return null;
  let cost: number;
  switch (input.kind) {
    case "bulk":
      cost = input.used * input.price;
      break;
    case "dimensional":
      cost =
        input.used * (input.length_m ?? 0) * (input.width_m ?? 0) * input.price;
      break;
    case "equipment":
      cost = input.final_stock * input.price;
      break;
  }
  // Money has at most 2 decimals; this also hides float noise such as 0.1 * 3.
  return Math.round(cost * 100) / 100;
}

export function productKind(unit: string) {
  if (unit === "equipment") return "equipment";
  return unit === "m2" ? "dimensional" : "bulk";
}

export function stockValues(
  row: Parameters<typeof finalStock>[0] & {
    product: {
      unit: string;
      length_m?: number | null;
      width_m?: number | null;
      metadata: { price: number | null }[];
    };
  },
) {
  const final_stock = finalStock(row);
  const unit_price = row.product.metadata[0]?.price ?? null;
  return {
    final_stock,
    unit_price,
    daily_cost: dailyCost({
      price: unit_price,
      kind: productKind(row.product.unit),
      length_m: row.product.length_m ?? null,
      width_m: row.product.width_m ?? null,
      used: row.used,
      final_stock,
    }),
  };
}

// Older v1 documents kept only a report-local product ID. Match those by
// the catalog's unique fields, never by name alone.
export function packageKey(p: {
  name: string;
  unit: string;
  size: number;
  specific_gravity: number | null;
  length_m?: number | null;
  width_m?: number | null;
}) {
  return JSON.stringify([
    p.name.toLowerCase(),
    p.unit,
    p.size,
    p.specific_gravity,
    p.length_m,
    p.width_m,
  ]);
}

// An unpriced product with no billable quantity contributes zero. Any other
// missing price leaves the total unknown, including historical costs.
export function inventoryCosts(
  days: {
    date: string;
    section: string;
    rows: Parameters<typeof stockValues>[0][];
  }[],
  date: string,
  section: string,
) {
  const entries = days
    .filter((day) => day.date <= date)
    .flatMap((day) =>
      day.rows.map((row) => {
        const { daily_cost, final_stock } = stockValues(row);
        const quantity =
          row.product.unit === "equipment" ? final_stock : row.used;
        return {
          date: day.date,
          section: day.section,
          cost: quantity === 0 ? 0 : daily_cost,
        };
      }),
    );
  function total(rows: typeof entries) {
    if (!rows.length) return null;
    let cents = 0;
    for (const row of rows) {
      if (row.cost === null) return null;
      cents += Math.round(row.cost * 100);
    }
    return cents / 100;
  }
  return {
    daily: total(entries.filter((entry) => entry.date === date)),
    section: total(entries.filter((entry) => entry.section === section)),
    monthly: total(
      entries.filter((entry) => entry.date.slice(0, 7) === date.slice(0, 7)),
    ),
    cumulative: total(entries),
  };
}
