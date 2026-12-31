import {
  createInventorySchema,
  inventoryParamsSchema,
  inventoryQuerySchema,
  updateInventorySchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import {
  InventoryConflict,
  InventoryNotFound,
  inventoryService,
} from "./service";

const scope = { query: inventoryQuerySchema, params: inventoryParamsSchema };
export const inventoryRoutes = new Elysia({ prefix: "/inventory" })
  .error({ InventoryConflict, InventoryNotFound })
  .onError(({ code, error }) => {
    if (code === "InventoryNotFound")
      return status(404, {
        message: "Well, report, product or inventory row not found.",
      });
    if (code === "InventoryConflict")
      return status(409, { message: error.message });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Enter whole quantities from 0 to 1,000,000.",
      });
    if (code === "UNKNOWN" || code === "VALIDATION") {
      const cause = error.cause;
      if (cause && typeof cause === "object" && "code" in cause) {
        if (cause.code === "23505")
          return status(409, {
            message: "This product is already in the inventory.",
          });
        if (cause.code === "23503")
          return status(409, {
            message: "The well or product is no longer available.",
          });
      }
      console.error("Inventory operation failed", error);
      return status(500, { message: "Inventory operation failed." });
    }
  })
  .get("/", ({ query }) => inventoryService.list(query), {
    query: inventoryQuerySchema,
  })
  .post(
    "/",
    async ({ query, body }) =>
      status(201, await inventoryService.create(query, body)),
    { query: inventoryQuerySchema, body: createInventorySchema },
  )
  .patch(
    "/:id",
    ({ query, params, body }) =>
      inventoryService.change(query, params.id, body),
    { ...scope, body: updateInventorySchema },
  )
  .delete(
    "/:id",
    ({ query, params }) => inventoryService.change(query, params.id, null),
    scope,
  );
