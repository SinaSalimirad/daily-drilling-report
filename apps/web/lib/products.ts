import {
  type InventoryQuery,
  type Product,
  productSchema,
} from "@daily-drilling-report/validations";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import { unwrap } from "./records";

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async ({ signal }) =>
    productSchema
      .array()
      .parse(unwrap(await api.products.get({ fetch: { signal } }))),
  retry: 1,
});

export function inventoryQuery(query: InventoryQuery) {
  return queryOptions({
    queryKey: [
      "inventory",
      query.well_id,
      query.snapshot_id ?? "current",
      query.date,
    ],
    queryFn: async ({ signal }) =>
      unwrap(await api.inventory.get({ query, fetch: { signal } })),
    retry: 1,
  });
}
type Sheet = Awaited<ReturnType<typeof api.inventory.get>>;
export type StockRow = NonNullable<Sheet["data"]>[number];

export function packageText(
  p: Pick<Product, "unit" | "size"> & {
    length_m?: number | null;
    width_m?: number | null;
  },
) {
  if (p.unit === "m2") return `${p.length_m} × ${p.width_m} m`;
  if (p.unit === "equipment")
    return p.size === 1 ? "Equipment" : `${p.size} units`;
  return `${p.size} ${p.unit}`;
}
export const priceText = (price: number | null) =>
  price?.toLocaleString("en-US", { maximumFractionDigits: 5 }) ?? "—";
export const originText = (origin: Product["origin"]) =>
  origin === "origin" ? "Local" : "Foreign";
