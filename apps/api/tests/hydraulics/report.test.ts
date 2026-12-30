import { describe, expect, spyOn, test } from "bun:test";
import { snapshotRepository } from "@daily-drilling-report/db";
import { hydraulicsRoutes } from "../../src/modules/hydraulics";
import { calculateWellReport } from "../../src/modules/hydraulics/report";
import { createSnapshot } from "../fixtures/snapshot";

describe("GET /hydraulics/report", () => {
  test("snapshot report reads only the requested document and never writes calculated data", async () => {
    const doc = createSnapshot();
    const well_id = doc.well.id;
    const snapshot_id = crypto.randomUUID();
    const before = structuredClone(doc);
    const current = spyOn(
      snapshotRepository,
      "currentHydraulics",
    ).mockResolvedValue(undefined);
    const find = spyOn(snapshotRepository, "find").mockResolvedValue({
      document: doc,
      id: snapshot_id,
      well_id,
      report_no: 1,
      date: "2026-03-01",
      created_at: new Date(),
      updated_at: new Date(),
    });
    try {
      const response = await hydraulicsRoutes.handle(
        new Request(
          `http://localhost/hydraulics/report?well_id=${well_id}&snapshot_id=${snapshot_id}`,
        ),
      );
      expect(response.status).toBe(200);
      expect(find).toHaveBeenCalledWith(snapshot_id, well_id);
      expect(current).not.toHaveBeenCalled();
      const result = await response.json();
      expect(result).toEqual(calculateWellReport(doc, snapshot_id));
      expect(doc).toEqual(before);
      expect(result.sample.sample_id).toBe(doc.mudProperties[1].id);
      expect(result.pits.onLoopBbl).toBe(100);
      expect(result.pumps.loopGpm).toBeGreaterThan(490);
      expect(result.hydraulics.correctedEcd.td.actual.ecdPpg).toBeGreaterThan(
        12,
      );
    } finally {
      find.mockRestore();
      current.mockRestore();
    }
  });
});

describe("calculateWellReport", () => {
  test("bit HSI uses the Assembly diameter and falls back for older reports without a bit row", () => {
    const doc = createSnapshot();
    if (!doc.bit) throw Error("Missing test bit");
    doc.bit.diameter_in = 8.5;
    const run = () => calculateWellReport(doc, null).hydraulics.bit;
    const legacy = run();
    expect(legacy?.hsi).toBeGreaterThan(0);

    const row = {
      id: crypto.randomUUID(),
      mode: "simple" as const,
      tool: "drill_bit" as const,
      length: 1,
      outer_diameter: 7.875,
      inner_diameter: 2,
    };
    doc.assembly.rows.push(row);
    const updated = run();
    expect(updated?.pressureLossPsi).toBe(legacy?.pressureLossPsi);
    expect(updated?.hsi).toBeGreaterThan(legacy?.hsi ?? 0);

    doc.assembly.rows.push({ ...row, id: crypto.randomUUID() });
    expect(run()?.hsi).toBeNull();
  });

  test("missing selection keeps geometry and flow without using pit density or a fallback sample", () => {
    const doc = createSnapshot();
    doc.mudProperties[1].selected_for_hydraulics = false;
    const report = calculateWellReport(doc, null);
    expect(report.sample).toBeNull();
    expect(report.hydraulics.diagnostics).toContain(
      "missing:hydraulics_sample",
    );
    expect(report.hydraulics.ecd.td?.virtual.ecdPpg).toBeNull();
    expect(report.hydraulics.annularBbl).toBeGreaterThan(0);
    expect(report.pumps.loopGpm).toBeGreaterThan(0);
  });

  test("no readings, unknown routes, disconnection and stopped pumps stay distinct", () => {
    const doc = createSnapshot();
    const snapshot_id = crypto.randomUUID();
    const calc = () => calculateWellReport(doc, snapshot_id);
    doc.pumps[0].routed = null;
    expect(calc().pumps.loopGpm).toBeNull();
    doc.pumps[0].routed = false;
    expect(calc().pumps.loopGpm).toBe(0);
    doc.pumps[0].routed = true;
    doc.pumpReadings[0].spm = 0;
    expect(calc().pumps.connectedCount).toBe(1);
    expect(calc().pumps.runningCount).toBe(0);
    doc.pumpReadings = [];
    doc.pitReadings = [];
    expect(calc().pumps.loopGpm).toBeNull();
    expect(calc().pits.onLoopBbl).toBeNull();
  });
});
