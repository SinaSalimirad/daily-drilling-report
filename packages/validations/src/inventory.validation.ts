import { z } from "zod";
export const inventoryQuerySchema = z.strictObject({
  well_id: z.uuid(),
  snapshot_id: z.uuid().optional(),
  date: z.iso.date().optional(),
});
export const inventoryParamsSchema = z.strictObject({ id: z.uuid() });
const count = z.int32().min(0).max(1_000_000);
const movements = z
  .strictObject({
    initial: count,
    received: count,
    used: count,
    returned: count,
  })
  .partial();
export const createInventorySchema = movements.extend({ product_id: z.uuid() });
export const updateInventorySchema = movements.refine(
  (row) => Object.keys(row).length > 0,
  "Provide a quantity.",
);
export type InventoryQuery = z.infer<typeof inventoryQuerySchema>;
export type CreateInventory = z.infer<typeof createInventorySchema>;
export type UpdateInventory = z.infer<typeof updateInventorySchema>;
