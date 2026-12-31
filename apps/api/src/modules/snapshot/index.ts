import {
  inventoryRepository,
  snapshotRepository,
} from "@daily-drilling-report/db";
import {
  assemblyGridSchema,
  createSnapshotSchema,
  snapshotParamsSchema,
  snapshotQuerySchema,
  wellboreGridSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { buildDailyReport } from "./daily-report";
import { buildDocument, editSections, ReportConflict } from "./document";

import { editSnapshot, readSnapshot } from "./service";

const missing = () => status(404, { message: "Report unavailable" });
const conflict = () =>
  status(409, { message: "Report changed or already exists" });
export const snapshotRoutes = new Elysia({ prefix: "/snapshots" })
  .error({ ReportConflict })
  .onError(({ code, error }) => {
    if (code === "ReportConflict") return conflict();
    if (code === "UNKNOWN") {
      const cause = error.cause;
      if (
        cause &&
        typeof cause === "object" &&
        "code" in cause &&
        cause.code === "40001"
      )
        return conflict();
      console.error("Report operation failed", error);
      return status(500, { message: "Report operation failed" });
    }
  })
  .get("/", ({ query }) => snapshotRepository.list(query.well_id), {
    query: snapshotQuerySchema,
  })
  .post(
    "/",
    async ({ body }) => {
      const result = await snapshotRepository.create(body, buildDocument);
      if (result === "missing")
        return status(404, { message: "Well not found" });
      if (result === "conflict") return conflict();
      return result;
    },
    { body: createSnapshotSchema },
  )
  .get(
    "/:id/dmr",
    async ({ params, query, set }) => {
      const row = await snapshotRepository.find(params.id, query.well_id);
      if (!row?.document) return missing();
      set.headers["cache-control"] = "no-store";
      const doc = readSnapshot(row.document, query.well_id);
      const history = await inventoryRepository.history(
        query.well_id,
        row.date,
      );
      return buildDailyReport(row, doc, history);
    },
    { params: snapshotParamsSchema, query: snapshotQuerySchema },
  )
  .get(
    "/:id",
    async ({ params, query }) => {
      const row = await snapshotRepository.find(params.id, query.well_id);
      if (!row?.document) return missing();
      return readSnapshot(row.document, query.well_id);
    },
    { params: snapshotParamsSchema, query: snapshotQuerySchema },
  )
  .put(
    "/:id/assembly",
    async ({ params, body }) => {
      const result = await editSnapshot(params.id, body.well_id, (doc) => {
        if (body.revision !== doc.assembly.revision) throw new ReportConflict();
        doc.assembly = { ...body, revision: crypto.randomUUID() };
      });
      return result?.assembly ?? missing();
    },
    { params: snapshotParamsSchema, body: assemblyGridSchema },
  )
  .put(
    "/:id/wellbores",
    async ({ params, body }) => {
      const result = await editSnapshot(params.id, body.well_id, (doc) => {
        doc.wellbores = editSections(doc.wellbores, body);
      });
      return result?.wellbores ?? missing();
    },
    { params: snapshotParamsSchema, body: wellboreGridSchema },
  );
