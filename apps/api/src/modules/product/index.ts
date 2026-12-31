import {
  productInputSchema,
  productParamsSchema,
  productSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { ProductNotFound, productService } from "./service";

export const productRoutes = new Elysia({ prefix: "/products" })
  .error({ ProductNotFound })
  .onError(({ code, error }) => {
    if (code === "ProductNotFound")
      return status(404, { message: "Product not found." });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, { message: "Invalid product details." });
    if (code === "UNKNOWN" || code === "VALIDATION") {
      const cause = error.cause;
      if (cause && typeof cause === "object" && "code" in cause) {
        if (cause.code === "23505")
          return status(409, { message: "This product already exists." });
        if (cause.code === "23503")
          return status(409, {
            message: "This product is still in use in inventory.",
          });
      }
      console.error("Product operation failed", error);
      return status(500, { message: "Product operation failed." });
    }
  })
  .get("/", () => productService.list(), { response: productSchema.array() })
  .get("/:id", ({ params }) => productService.get(params.id), {
    params: productParamsSchema,
    response: productSchema,
  })
  .post("/", async ({ body }) => status(201, await productService.save(body)), {
    body: productInputSchema,
    response: { 201: productSchema },
  })
  .put("/:id", ({ params, body }) => productService.save(body, params.id), {
    params: productParamsSchema,
    body: productInputSchema,
    response: productSchema,
  })
  .delete("/:id", ({ params }) => productService.remove(params.id), {
    params: productParamsSchema,
  });
