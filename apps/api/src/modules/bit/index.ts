import {
  bitQuerySchema,
  bitResponseSchema,
  deleteBitSchema,
  saveBitSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { BitConflict, BitNotFound, bitService } from "./service";

export const bitRoutes = new Elysia({ prefix: "/bits" })
  .error({ BitNotFound, BitConflict })
  .onError(({ code, error }) => {
    if (code === "BitNotFound")
      return status(404, { message: "Well or report not found" });
    if (code === "BitConflict")
      return status(409, {
        message: "Bit settings changed. Reload before saving.",
      });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Invalid bit settings",
        issues: error.all.map(({ path, message }) => ({ path, message })),
      });
    if (code === "UNKNOWN" || code === "VALIDATION") {
      console.error("Bit operation failed", error);
      return status(500, { message: "Bit operation failed" });
    }
  })
  .get("/", ({ query }) => bitService.get(query), {
    query: bitQuerySchema,
    response: bitResponseSchema,
  })
  .put("/", ({ body }) => bitService.save(body), {
    body: saveBitSchema,
    response: bitResponseSchema,
  })
  .delete("/", ({ query }) => bitService.save(query), {
    query: deleteBitSchema,
    response: bitResponseSchema,
  });
