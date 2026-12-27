import {
  assemblyGridSchema,
  assemblyQuerySchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import {
  AssemblyConflict,
  AssemblyWellNotFound,
  assemblyService,
} from "./service";

export const assemblyRoutes = new Elysia({ prefix: "/assemblies" })
  .error({ AssemblyConflict, AssemblyWellNotFound })
  .onError(({ code, error }) => {
    switch (code) {
      case "AssemblyWellNotFound":
        return status(404, { message: "Well not found" });
      case "AssemblyConflict":
        return status(409, {
          message: "Assembly changed. Reload before saving.",
        });
      case "PARSE":
        return status(400, { message: "Invalid request body" });
      case "VALIDATION":
        if (error.type !== "response")
          return status(422, {
            message: "Invalid assembly input",
            issues: error.all.map(({ path, message }) => ({ path, message })),
          });
        break;
      case "UNKNOWN":
        if (
          error.cause &&
          typeof error.cause === "object" &&
          "code" in error.cause &&
          error.cause.code === "23505"
        )
          return status(409, { message: "Assembly row ID already in use." });
        break;
      default:
        return;
    }
    console.error("Assembly operation failed", error);
    return status(500, { message: "Assembly operation failed" });
  })
  .get("/", ({ query }) => assemblyService.get(query), {
    query: assemblyQuerySchema,
    response: assemblyGridSchema,
  })
  .put("/", ({ body }) => assemblyService.save(body), {
    body: assemblyGridSchema,
    response: assemblyGridSchema,
  });
