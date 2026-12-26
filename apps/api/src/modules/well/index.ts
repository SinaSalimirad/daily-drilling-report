import { Elysia, status } from "elysia";
import { WellModel } from "./model";
import { WellInUse, WellNotFound, wellService } from "./service";

export const wellRoutes = new Elysia({ prefix: "/wells" })
  .error({ WellNotFound, WellInUse })
  .onError(({ code, error }) => {
    switch (code) {
      case "WellNotFound":
        return status(404, { message: "Well not found" });
      case "WellInUse":
        return status(409, { message: "Well has related records" });
      case "PARSE":
        return status(400, { message: "Invalid request body" });
      case "VALIDATION":
        if (error.type !== "response")
          return status(422, {
            message: "Invalid well input",
            issues: error.all.map(({ path, message }) => ({ path, message })),
          });
        break;
      case "UNKNOWN":
        break;
      default:
        return;
    }
    console.error("Well operation failed", error);
    return status(500, { message: "Well operation failed" });
  })
  .get("/", () => wellService.list(), { response: WellModel.list })
  .post("/", async ({ body }) => status(201, await wellService.create(body)), {
    body: WellModel.createBody,
    response: { 201: WellModel.well },
  })
  .get("/:id", ({ params }) => wellService.get(params.id), {
    params: WellModel.params,
    response: WellModel.well,
  })
  .patch("/:id", ({ params, body }) => wellService.update(params.id, body), {
    params: WellModel.params,
    body: WellModel.updateBody,
    response: WellModel.well,
  })
  .delete(
    "/:id",
    async ({ params }) => {
      await wellService.remove(params.id);
      return new Response(null, { status: 204 });
    },
    { params: WellModel.params },
  );
