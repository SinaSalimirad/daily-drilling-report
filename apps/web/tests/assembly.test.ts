import { describe, expect, test } from "bun:test";
import type { AssemblyGrid } from "@daily-drilling-report/validations";
import { assemblyPayload, fromGrid } from "../app/assembly/_lib/assembly-api";

import { preview } from "../lib/equipment";

function legacy(): AssemblyGrid {
  return {
    well_id: crypto.randomUUID(),
    revision: null,
    operating: {
      bit: "10000",
      total: "11000",
      start: "50",
      od: "5",
      bore: "4.276",
      pressure: "2300",
    },
    rows: [
      {
        id: crypto.randomUUID(),
        tool: "drill_pipe",
        mode: "simple",
        length: 3000,
        outer_diameter: 4.5,
        inner_diameter: 3.826,
      },
      {
        id: crypto.randomUUID(),
        tool: "drill_collar",
        mode: "detailed",
        sections: [600, 212].map((length) => ({
          id: crypto.randomUUID(),
          name: "Collar",
          length,
          outer_diameter: 6.25,
          inner_diameter: 2.8125,
        })),
      },
    ],
  };
}
describe("Unified assembly", () => {
  test("legacy geometry becomes one editable pipe without double counting", () => {
    const grid = legacy();
    const equipment = fromGrid(grid);
    expect(equipment.assembly.map((t) => t.tool)).toEqual([
      "drill_pipe",
      "drill_pipe",
      "drill_collar",
    ]);
    expect(equipment.assembly[0].length).toBe("6188");
    const saved = assemblyPayload({ ...grid, equipment });
    expect(saved.rows).toHaveLength(3);
    expect(saved.operating?.od).toBe("");
    expect(saved.operating?.bore).toBe("");
    expect(saved.rows.slice(1)).toEqual(grid.rows);
    const reloaded = fromGrid(saved);
    expect(reloaded.assembly[0].length).toBe("6188");
    const actual = preview(reloaded, grid.well_id).assembly;
    expect(actual.inserted?.lengthFt).toBe(9950);
    expect(actual.inserted?.parts[0].lengthFt).toBe(6138);
    expect(actual.inserted?.parts.map((p) => p.assemblyId)).toEqual([
      saved.rows[0].id,
      saved.rows[1].id,
      saved.rows[2].id,
      saved.rows[2].id,
    ]);
  });
  test("a longer or shorter string suspends submerged results until Bit MD matches", () => {
    const grid = legacy();
    const equipment = fromGrid(grid);
    for (const bit of [8000, 10050, 10010, 10000.0001, 9999.9999]) {
      equipment.operating.bit = String(bit);
      const result = preview(equipment, grid.well_id);
      expect(result.assembly.configured.lengthFt).toBe(10000);
      expect(result.assembly.lengthDifferenceFt).toBeCloseTo(10000 - bit, 6);
      expect(result.diagnostics).toContain("invalid:string_length");
      expect(result.assembly.inserted).toBeNull();
      expect(result.assembly.partiallyInserted).toBeNull();
      expect(result.intervals).toBeNull();
      expect(result.annularBbl).toBeNull();
      expect(equipment.assembly[0].length).toBe("6188");
    }
    equipment.operating.bit = "10000";
    for (const start of [0, 50, 6200]) {
      equipment.operating.start = String(start);
      const { assembly } = preview(equipment, grid.well_id);
      expect(assembly.lengthDifferenceFt).toBe(0);
      expect(assembly.diagnostics).not.toContain("invalid:string_length");
      expect(assembly.inserted?.lengthFt).toBe(10000 - start);
      expect(assembly.inserted?.parts[0].topFt).toBe(start);
    }
  });
  test("missing inputs and floating point noise do not trigger length warnings", () => {
    const grid = legacy();
    const equipment = fromGrid(grid);
    equipment.operating.bit = "";
    expect(
      preview(equipment, grid.well_id).assembly.lengthDifferenceFt,
    ).toBeNull();
    equipment.operating.bit = "812.3";
    equipment.assembly[0].length = "";
    expect(
      preview(equipment, grid.well_id).assembly.lengthDifferenceFt,
    ).toBeNull();
    equipment.assembly[0].length = "0.1";
    equipment.assembly[1].length = "0.2";
    const result = preview(equipment, grid.well_id);
    expect(result.assembly.lengthDifferenceFt).toBe(0);
    expect(result.assembly.inserted?.lengthFt).toBeCloseTo(762.3);
  });
  test("depth and component edits leave the entered lengths unchanged", () => {
    const grid = legacy();
    const equipment = fromGrid(grid);
    equipment.operating.bit = "10400";
    equipment.assembly[2].parts[0].length = "600.25";
    const saved = assemblyPayload({ ...grid, equipment });
    const reloaded = fromGrid(saved);
    expect(reloaded.assembly[0].length).toBe("6188");
    const result = preview(reloaded, grid.well_id);
    expect(result.assembly.topFt).toBe(399.75);
    expect(result.assembly.inserted).toBeNull();
    expect(result.annularBbl).toBeNull();
    reloaded.assembly[0].length = "6587.75";
    expect(preview(reloaded, grid.well_id).assembly.inserted?.lengthFt).toBe(
      10350,
    );
  });
  test("a manual assembly cannot grow an extra interval when no pipe is configured", () => {
    const grid = legacy();
    const equipment = fromGrid({ ...grid, operating: null });
    equipment.operating.bit = "5000";
    const result = preview(equipment, grid.well_id);
    expect(result.assembly.configured.lengthFt).toBe(3812);
    expect(result.assembly.uniformFullFt).toBe(0);
    expect(result.assembly.inserted).toBeNull();
    expect(result.assembly.positions).toHaveLength(3);
  });
  test("specifications stay attached to the converted and detailed tools after reorder", () => {
    const grid = legacy();
    if (!grid.operating) throw Error();
    grid.operating.specs = { uniform: { weight: "19.5", grade: "S-135" } };
    const equipment = fromGrid(grid);
    equipment.assembly[2].weight = "84";
    equipment.assembly.reverse();
    const saved = assemblyPayload({ ...grid, equipment });
    expect(saved.operating?.specs?.uniform).toBeUndefined();
    expect(fromGrid(saved).assembly.map((t) => t.weight)).toEqual([
      "84",
      undefined,
      "19.5",
    ]);
    expect(fromGrid(saved).assembly[2].grade).toBe("S-135");
  });
});
