import { snapshotRepository } from "@daily-drilling-report/db";
import {
  assemblyGridSchema,
  createSnapshotSchema,
  type SnapshotDocument,
  snapshotDocumentSchema,
  snapshotParamsSchema,
  snapshotQuerySchema,
  wellboreGridSchema,
} from "@daily-drilling-report/validations";
import { Elysia, status } from "elysia";
import { buildDocument, editSections, ReportConflict } from "./document";

function read(document: unknown, wellId: string) {
  const parsed = snapshotDocumentSchema.parse(document);
  if (parsed.well.id !== wellId) throw Error("Invalid report owner");
  return parsed;
}
const missing = () => status(404, { message: "Report unavailable" });
const conflict = () =>
  status(409, { message: "Report changed or already exists" });
async function edit(
  id: string,
  wellId: string,
  change: (doc: SnapshotDocument) => void,
) {
  return snapshotRepository.edit(id, wellId, (value) => {
    const doc = read(value, wellId);
    change(doc);
    return snapshotDocumentSchema.parse(doc);
  });
}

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
    "/:id",
    async ({ params, query }) => {
      const row = await snapshotRepository.find(params.id, query.well_id);
      if (!row?.document) return missing();
      return read(row.document, query.well_id);
    },
    { params: snapshotParamsSchema, query: snapshotQuerySchema },
  )
  .put(
    "/:id/assembly",
    async ({ params, body }) => {
      const result = await edit(params.id, body.well_id, (doc) => {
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
      const result = await edit(params.id, body.well_id, (doc) => {
        doc.wellbores = editSections(doc.wellbores, body);
      });
      return result?.wellbores ?? missing();
    },
    { params: snapshotParamsSchema, body: wellboreGridSchema },
  );
