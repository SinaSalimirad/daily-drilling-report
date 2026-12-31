import { expect, spyOn, test } from "bun:test";
import {
  inventoryRepository,
  productRepository,
  snapshotRepository,
  wellRepository,
} from "@daily-drilling-report/db";
import {
  createInventorySchema,
  productInputSchema,
  updateInventorySchema,
} from "@daily-drilling-report/validations";
import { inventoryRoutes } from "../../src/modules/inventory";
import { type Item, inventoryRows } from "../../src/modules/inventory/report";
import { createSnapshot } from "../fixtures/snapshot";

const uuid = () => crypto.randomUUID();
function item(): Item {
  return {
    id: uuid(),
    product_id: uuid(),
    initial: 10,
    received: 3,
    used: 2,
    returned: 1,
    product: {
      id: uuid(),
      name: "Barite",
      size: 25,
      unit: "kg",
      specific_gravity: null,
      metadata: [{ id: uuid(), origin: "foreign", price: 5 }],
    },
  };
}

test("A saved product keeps its identity across catalog edits and local snapshot copies", () => {
  const { wellbores } = createSnapshot();
  const active = { ...wellbores[0], source_id: uuid() };
  const today = item();
  const earlier = {
    ...today,
    id: uuid(),
    used: 4,
    product: {
      ...today.product,
      id: uuid(),
      name: "Old name",
      metadata: [{ id: uuid(), origin: "foreign", price: 2 }],
    },
  };
  const { rows, costs } = inventoryRows([today], [active], "2026-03-04", [
    { date: "2026-03-04", inventory: [today], wellbores: [active] },
    {
      date: "2026-03-02",
      inventory: [earlier],
      wellbores: [{ ...active, id: uuid(), bottom_md: 100 }],
    },
    {
      date: "2026-02-28",
      inventory: [earlier],
      wellbores: [{ ...active, source_id: uuid() }],
    },
  ]);
  expect(rows[0]).toMatchObject({
    final_stock: 10,
    previous_stock: 8,
    monthly_used: 6,
    cumulative_used: 10,
    section_used: 6,
    daily_cost: 10,
  });
  expect(costs).toEqual({
    daily: 10,
    section: 18,
    monthly: 18,
    cumulative: 26,
  });
});

test("Legacy inventory links by package without merging another size of the same product", () => {
  const { wellbores } = createSnapshot();
  const today = item();
  const old = {
    ...today,
    product_id: undefined,
    product: { ...today.product, id: uuid(), name: "BARITE" },
  };
  const other = { ...old, product: { ...old.product, size: 50 }, used: 20 };
  const { rows } = inventoryRows([today], wellbores, "2026-03-04", [
    { date: "2026-03-01", inventory: [old, other], wellbores },
  ]);
  expect(rows[0].cumulative_used).toBe(4);
  expect(rows[0].previous_stock).toBe(10);
});

test("Missing prices only suppress totals that require them", () => {
  const free = { ...item(), used: 0 };
  free.product.metadata = [];
  const { costs } = inventoryRows([item(), free], [], "2026-03-04", [
    { date: "2026-02-28", inventory: [{ ...free, used: 1 }], wellbores: [] },
  ]);
  expect(costs).toEqual({
    daily: 10,
    monthly: 10,
    cumulative: null,
    section: null,
  });
});

test("Inventory rejects fractional counts, negative values, empty patches and reassignment", () => {
  const product_id = uuid();
  expect(createInventorySchema.safeParse({ product_id }).success).toBe(true);
  for (const used of [0.5, -1, 1_000_001])
    expect(createInventorySchema.safeParse({ product_id, used }).success).toBe(
      false,
    );
  for (const patch of [
    {},
    { well_id: uuid() },
    { product_id },
    { initial: 1, product_id },
  ])
    expect(updateInventorySchema.safeParse(patch).success).toBe(false);
});

test("Products enforce unit-specific measures and decimal precision", () => {
  const bulk = {
    name: " Lime ",
    unit: "kg",
    size: 25,
    specific_gravity: 1.123,
    length_m: null,
    width_m: null,
    origin: "origin",
    price: 1.12345,
  };
  expect(productInputSchema.parse(bulk).name).toBe("Lime");
  for (const patch of [
    { size: 0 },
    { name: " " },
    { price: 1.123456 },
    { unit: "equipment" },
    { unit: "m2" },
    { length_m: 25 },
  ]) {
    expect(productInputSchema.safeParse({ ...bulk, ...patch }).success).toBe(
      false,
    );
  }
  const equipment = {
    ...bulk,
    unit: "equipment",
    specific_gravity: null,
    size: 1,
  };
  expect(productInputSchema.safeParse(equipment).success).toBe(true);
  expect(
    productInputSchema.safeParse({
      ...equipment,
      unit: "m2",
      length_m: 2,
      width_m: 3,
    }).success,
  ).toBe(true);
});

test("New stock defaults to the last closing balance for the selected well and preserves explicit zero", async () => {
  const { well } = createSnapshot();
  const earlier = item();
  const product_id = uuid();
  earlier.product_id = product_id;
  const now = new Date();
  const owner = spyOn(wellRepository, "find").mockResolvedValue({
    ...well,
    created_at: now,
    updated_at: now,
  });
  const product = spyOn(productRepository, "find").mockResolvedValue({
    id: product_id,
    name: "Barite",
    unit: "kg",
    size: 25,
    specific_gravity: null,
    length_m: null,
    width_m: null,
    metadata_id: null,
    price: null,
    origin: null,
  });
  const history = spyOn(inventoryRepository, "history").mockResolvedValue([
    { date: "2026-03-02", inventory: [item()], wellbores: [] },
    { date: "2026-03-01", inventory: [earlier], wellbores: [] },
  ]);
  const create = spyOn(inventoryRepository, "create").mockResolvedValue({
    id: uuid(),
  });
  const post = (initial?: number) =>
    inventoryRoutes.handle(
      new Request(
        `http://localhost/inventory?well_id=${well.id}&date=2026-03-03`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ product_id, initial, used: 1 }),
        },
      ),
    );
  try {
    expect((await post()).status).toBe(201);
    expect(history).toHaveBeenCalledWith(well.id, "2026-03-03");
    expect(create).toHaveBeenCalledWith(well.id, product_id, {
      initial: 10,
      received: 0,
      used: 1,
      returned: 0,
    });
    expect((await post(0)).status).toBe(201);
    expect(history).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(well.id, product_id, {
      initial: 0,
      received: 0,
      used: 1,
      returned: 0,
    });
  } finally {
    owner.mockRestore();
    product.mockRestore();
    history.mockRestore();
    create.mockRestore();
  }
});

test("A missing or foreign report cannot fall back to current inventory", async () => {
  const id = uuid(),
    well = uuid();
  const find = spyOn(snapshotRepository, "find").mockResolvedValue(undefined);
  const current = spyOn(inventoryRepository, "find").mockResolvedValue(
    undefined,
  );
  try {
    const response = await inventoryRoutes.handle(
      new Request(
        `http://localhost/inventory?well_id=${well}&snapshot_id=${id}`,
      ),
    );
    expect(response.status).toBe(404);
    expect(find).toHaveBeenCalledWith(id, well);
    expect(current).not.toHaveBeenCalled();
  } finally {
    find.mockRestore();
    current.mockRestore();
  }
});
