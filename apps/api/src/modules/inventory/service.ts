import { finalStock, packageKey } from "@daily-drilling-report/calc";
import {
  inventoryRepository,
  productRepository,
  snapshotRepository,
  wellRepository,
} from "@daily-drilling-report/db";
import type {
  CreateInventory,
  InventoryQuery,
  UpdateInventory,
} from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";
import { type Item, inventoryRows, priorItems } from "./report";

export class InventoryNotFound extends Error {}
export class InventoryConflict extends Error {}

async function saved({ snapshot_id, well_id }: InventoryQuery) {
  if (!snapshot_id) throw new InventoryNotFound();
  const row = await snapshotRepository.find(snapshot_id, well_id);
  if (!row?.document) throw new InventoryNotFound();
  return { date: row.date, ...readSnapshot(row.document, well_id) };
}
const day = (query: InventoryQuery) =>
  query.date ?? new Date().toISOString().slice(0, 10);

async function sheet(query: InventoryQuery) {
  if (query.snapshot_id) return saved(query);
  const current = await inventoryRepository.find(query.well_id);
  if (!current) throw new InventoryNotFound();
  const inventory: Item[] = current.stock.map(({ item, product }) => {
    const { id, name, unit, size, specific_gravity, length_m, width_m } =
      product;
    const { initial, received, used, returned } = item;
    const metadata = current.metadata
      .filter((m) => m.product_id === id)
      .map(({ id, origin, price }) => ({ id, origin, price }));
    return {
      id: item.id,
      product_id: id,
      initial,
      received,
      used,
      returned,
      product: {
        id,
        name,
        unit,
        size,
        specific_gravity,
        length_m,
        width_m,
        metadata,
      },
    };
  });
  return {
    date: day(query),
    inventory,
    wellbores: current.wellbores.map((row) => ({ ...row, source_id: row.id })),
  };
}

const duplicate = "This product is already in the inventory.";
async function create(query: InventoryQuery, input: CreateInventory) {
  const { well_id, snapshot_id } = query;
  const report = snapshot_id ? await saved(query) : null;
  if (!report && !(await wellRepository.find(well_id)))
    throw new InventoryNotFound();
  const product = await productRepository.find(input.product_id);
  if (!product) throw new InventoryNotFound();
  const { id, metadata_id, origin, price, ...fields } = product;
  const key = packageKey(fields);
  const matches = (row: Item) =>
    row.product_id ? row.product_id === id : packageKey(row.product) === key;
  let initial = input.initial;
  if (initial === undefined) {
    const history = await inventoryRepository.history(
      well_id,
      report?.date ?? day(query),
    );
    initial = 0;
    for (const prior of history) {
      const row = priorItems.parse(prior.inventory).find(matches);
      if (!row) continue;
      initial = finalStock(row);
      if (initial < 0 || initial > 2_147_483_647)
        throw new InventoryConflict(
          "Enter an initial stock. The previous balance is outside the allowed range.",
        );
      break;
    }
  }
  const counts = {
    initial,
    received: input.received ?? 0,
    used: input.used ?? 0,
    returned: input.returned ?? 0,
  };
  if (!snapshot_id) return inventoryRepository.create(well_id, id, counts);
  const rowId = crypto.randomUUID();
  const result = await editSnapshot(snapshot_id, well_id, (doc) => {
    if (doc.inventory.some(matches)) throw new InventoryConflict(duplicate);
    doc.inventory.push({
      id: rowId,
      product_id: id,
      ...counts,
      product: {
        ...fields,
        id: crypto.randomUUID(),
        metadata:
          metadata_id && origin
            ? [{ id: crypto.randomUUID(), origin, price }]
            : [],
      },
    });
  });
  if (!result) throw new InventoryNotFound();
  return { id: rowId };
}

async function change(
  { well_id, snapshot_id }: InventoryQuery,
  id: string,
  patch: UpdateInventory | null,
) {
  if (snapshot_id) {
    const result = await editSnapshot(snapshot_id, well_id, (doc) => {
      const index = doc.inventory.findIndex((row) => row.id === id);
      if (index === -1) throw new InventoryNotFound();
      if (patch) Object.assign(doc.inventory[index], patch);
      else doc.inventory.splice(index, 1);
    });
    if (!result) throw new InventoryNotFound();
  } else {
    const row = patch
      ? await inventoryRepository.update(well_id, id, patch)
      : await inventoryRepository.remove(well_id, id);
    if (!row) throw new InventoryNotFound();
  }
  return { id };
}

export const inventoryService = {
  async list(query: InventoryQuery) {
    const { inventory, wellbores, date } = await sheet(query);
    const history = inventory.length
      ? await inventoryRepository.history(query.well_id, date)
      : [];
    return inventoryRows(inventory, wellbores, date, history).rows;
  },
  create,
  change,
};
