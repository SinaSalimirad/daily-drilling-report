import {
  mudGridSchema,
  mudQuerySchema,
  mudResponseSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import {
  MudConflict,
  MudNotFound,
  mudInUseMessage,
  mudService,
} from "./service";

export const mudRoutes = new Elysia({ prefix: "/muds" })
  .error({ MudNotFound, MudConflict })
  .onError(({ code, error }) => {
    if (code === "MudNotFound")
      return status(404, { message: "Well or report not found" });
    if (code === "MudConflict") return status(409, { message: error.message });
    if (code === "VALIDATION" && error.type !== "response")
      return status(422, {
        message: "Invalid mud data",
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
          message:
            "table" in cause && cause.table === "pit_reading"
              ? mudInUseMessage
              : "A historical record still references this mud.",
        });
      console.error("Mud operation failed", error);
      return status(500, { message: "Mud operation failed" });
    }
  })
  .get("/", ({ query }) => mudService.get(query), {
    query: mudQuerySchema,
    response: mudResponseSchema,
  })
  .get(
    "/hydraulics",
    async ({ query }) => ({ sample: await mudService.hydraulics(query) }),
    { query: mudQuerySchema },
  )
  .put("/", ({ body }) => mudService.save(body), {
    body: mudGridSchema,
    response: mudResponseSchema,
  });
