import {
  pumpGridSchema,
  pumpQuerySchema,
  pumpResponseSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { PumpConflict, PumpNotFound, pumpService } from "./service";

export const pumpRoutes = new Elysia({ prefix: "/pumps" })
  .error({ PumpNotFound, PumpConflict })
  .onError(({ code, error }) => {
    if (code === "PumpNotFound")
      return status(404, { message: "Well or report not found" });
    if (code === "PumpConflict") return status(409, { message: error.message });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Invalid pump data",
        issues: error.all.map(({ path, message }) => ({ path, message })),
      });
    if (code === "UNKNOWN" || code === "VALIDATION") {
      const cause = error.cause;
      if (
        cause &&
        typeof cause === "object" &&
        "code" in cause &&
        cause.code === "23503"
      )
        return status(409, {
          message: "A historical reading still references this pump.",
        });
      console.error("Pump operation failed", error);
      return status(500, { message: "Pump operation failed" });
    }
  })
  .get("/", ({ query }) => pumpService.get(query), {
    query: pumpQuerySchema,
    response: pumpResponseSchema,
  })
  .put("/", ({ body }) => pumpService.save(body), {
    body: pumpGridSchema,
    response: pumpResponseSchema,
  });
