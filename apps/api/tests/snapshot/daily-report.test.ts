import { expect, spyOn, test } from "bun:test";
import {
  inventoryRepository,
  snapshotRepository,
} from "@daily-drilling-report/db";
import { snapshotRoutes } from "../../src/modules/snapshot";
import { createSnapshot } from "../fixtures/snapshot";

test("DMR uses the saved snapshot and distinguishes missing measurements from zero", async () => {
  const doc = createSnapshot();
  const well_id = doc.well.id;
  const id = crypto.randomUUID();
  const row = {
    id,
    well_id,
    report_no: 17,
    date: "2026-03-01",
    document: doc,
    created_at: new Date(),
    updated_at: new Date(),
  };
  const history = spyOn(inventoryRepository, "history").mockResolvedValue([]);
  const find = spyOn(snapshotRepository, "find").mockResolvedValue(row);
  const read = () =>
    snapshotRoutes.handle(
      new Request(`http://localhost/snapshots/${id}/dmr?well_id=${well_id}`),
    );
  try {
    doc.pumpReadings[0].spm = 0;
    doc.pitReadings[0].volume = 0;
    const response = await read();
    expect(response.status).toBe(200);
    expect(find).toHaveBeenCalledWith(id, well_id);
    const report = await response.json();
    expect(report.reportNo).toBe(17);
    expect(report.date).toBe(row.date);
    expect(report.bitDepth).toBe(1524);
    expect(report.samples[0].pvCp).toBeNull();
    expect(report.samples[1].pvCp).toBe(26);
    expect(report.pumps[0].spm).toBe(0);
    expect(report.flow).toBe(0);
    expect(report.volumes.active).toBe(0);
    expect(report.volumes.reserve).toBeNull();

    doc.pumpReadings = [];
    doc.pitReadings = [];
    const partial = await (await read()).json();
    expect(partial.flow).toBeNull();
    expect(partial.volumes.active).toBeNull();
    expect(partial.volumes.tcv).toBeNull();
    expect(partial.pumps[0].delivered).toBeNull();

    find.mockResolvedValue(undefined);
    expect((await read()).status).toBe(404);
  } finally {
    history.mockRestore();
    find.mockRestore();
  }
});
