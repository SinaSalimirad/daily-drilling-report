import {
  deleteHydraulicsSchema,
  hydraulicsQuerySchema,
  hydraulicsResponseSchema,
  saveHydraulicsSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import {
  HydraulicsConflict,
  HydraulicsNotFound,
  hydraulicsService,
} from "./service";

export const hydraulicsRoutes = new Elysia({ prefix: "/hydraulics" })
  .error({ HydraulicsNotFound, HydraulicsConflict })
  .onError(({ code, error }) => {
    if (code === "HydraulicsNotFound")
      return status(404, { message: "Well or report not found" });
    if (code === "HydraulicsConflict")
      return status(409, {
        message: "Hydraulics settings changed. Reload before saving.",
      });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Invalid hydraulics settings",
        issues: error.all.map(({ path, message }) => ({ path, message })),
      });
    if (code === "UNKNOWN" || code === "VALIDATION") {
      console.error("Hydraulics operation failed", error);
      return status(500, { message: "Hydraulics operation failed" });
    }
  })
  .get("/", ({ query }) => hydraulicsService.get(query), {
    query: hydraulicsQuerySchema,
    response: hydraulicsResponseSchema,
  })
  .get("/report", ({ query }) => hydraulicsService.report(query), {
    query: hydraulicsQuerySchema,
  })
  .put("/", ({ body }) => hydraulicsService.save(body), {
    body: saveHydraulicsSchema,
    response: hydraulicsResponseSchema,
  })
  .delete("/", ({ query }) => hydraulicsService.save(query), {
    query: deleteHydraulicsSchema,
    response: hydraulicsResponseSchema,
  });
