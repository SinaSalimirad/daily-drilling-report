import {
  pitGridSchema,
  pitQuerySchema,
  pitResponseSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { PitConflict, PitNotFound, pitService } from "./service";

export const pitRoutes = new Elysia({ prefix: "/pits" })
  .error({ PitNotFound, PitConflict })
  .onError(({ code, error }) => {
    if (code === "PitNotFound")
      return status(404, { message: "Well or report not found" });
    if (code === "PitConflict") return status(409, { message: error.message });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Invalid pit data",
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
          message: "A historical reading still references this pit.",
        });
      console.error("Pit operation failed", error);
      return status(500, { message: "Pit operation failed" });
    }
  })
  .get("/", ({ query }) => pitService.get(query), {
    query: pitQuerySchema,
    response: pitResponseSchema,
  })
  .put("/", ({ body }) => pitService.save(body), {
    body: pitGridSchema,
    response: pitResponseSchema,
  });
