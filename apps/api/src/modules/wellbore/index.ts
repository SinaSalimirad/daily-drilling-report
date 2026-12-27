import { Elysia, status } from "elysia";
import { WellboreModel } from "./model";
import { GridConflict, WellboreNotFound, wellboreService } from "./service";

export const wellboreRoutes = new Elysia({ prefix: "/wellbores" })
  .error({ GridConflict, WellboreNotFound })
  .onError(({ code, error }) => {
    switch (code) {
      case "GridConflict":
        return status(409, {
          message: "Sections changed. Reload before saving.",
        });
      case "WellboreNotFound":
        return status(404, { message: error.message });
      case "PARSE":
        return status(400, { message: "Invalid request body" });
      case "VALIDATION":
        if (error.type !== "response")
          return status(422, {
            message: "Invalid wellbore input",
            issues: error.all.map(({ path, message }) => ({ path, message })),
          });
        break;
      case "UNKNOWN":
        if (
          error.cause &&
          typeof error.cause === "object" &&
          "code" in error.cause &&
          error.cause.code === "23503"
        )
          return status(404, { message: "Well or planned wellbore not found" });
        break;
      default:
        return;
    }
    console.error("Wellbore operation failed", error);
    return status(500, { message: "Wellbore operation failed" });
  })
  .put("/", ({ body }) => wellboreService.saveGrid(body), {
    body: WellboreModel.grid,
    response: { 200: WellboreModel.list },
  })
  .get("/", ({ query }) => wellboreService.list(query.well_id), {
    query: WellboreModel.query,
    response: WellboreModel.list,
  })
  .post(
    "/",
    async ({ body }) => status(201, await wellboreService.create(body)),
    {
      body: WellboreModel.createBody,
      response: { 201: WellboreModel.section },
    },
  )
  .get("/:id", ({ params }) => wellboreService.get(params.id), {
    params: WellboreModel.params,
    response: WellboreModel.section,
  })
  .patch(
    "/:id",
    ({ params, body }) => wellboreService.update(params.id, body),
    {
      params: WellboreModel.params,
      body: WellboreModel.updateBody,
      response: WellboreModel.section,
    },
  )
  .delete(
    "/:id",
    async ({ params }) => {
      await wellboreService.remove(params.id);
      return new Response(null, { status: 204 });
    },
    { params: WellboreModel.params },
  );
