import { describe, expect, test } from "bun:test";
import {
  type Assembly,
  calculateBitHydraulics,
  calculateHydraulics,
  calculateTriplexPump,
} from "../../src";
import { required, verticalWell } from "../fixtures/hydraulics";
import { scenarios } from "./inputs";

for (const { cells, inputs } of scenarios) {
  describe(`DMR ${cells.report}`, () => {
    test("triplex displacement, active SPM and system horsepower", () => {
      let total = 0;
      for (const [stroke, liner, eff, spm, gal] of [
        [cells.BL37, cells.BN37, cells.BM37, cells.AP10, cells.BP37],
        [cells.BL38, cells.BN38, cells.BM38, cells.AP12, cells.BP38],
        [cells.BL39, cells.BN39, cells.BM39, cells.AP14, cells.BP39],
      ] as const) {
        const pump = calculateTriplexPump(stroke, liner, eff, spm);
        expect(pump.galPerStroke).toBeCloseTo(gal, 2);
        if (spm != null) total += required(pump.gpm);
        else expect(pump.gpm).toBeNull();
      }
      expect(total).toBeCloseTo(cells.G391, 0);
      expect(total).toBeCloseTo(
        cells.report === "015" ? 418.607021 : 419.27563,
        5,
      );
      const bit = calculateBitHydraulics({
        flowGpm: cells.G391,
        standpipePressurePsi: cells.AP16,
        mudWeightPpg: cells.J431,
        knownTfaIn2: cells.O394,
      });
      expect(bit.systemHhp).toBeCloseTo(cells.AH405, 4);
      expect(cells.AH400).toBe("#DIV/0!");
      expect(bit.pressureLossPsi).toBeNull();
      expect(bit.diagnostics).toContain("invalid:known_tfa");
    });

    test("raw assembly with zero OD and blocked motor cannot yield a valid pressure balance", () => {
      const rows = [
        [cells.B412, cells.D412, cells.F412, "heavy_weight_drill_pipe"],
        [cells.B413, cells.D413, cells.F413, "drill_collar"],
        [cells.B414, cells.D414, cells.F414, "other"],
        [cells.B415, cells.D415, cells.F415, "mud_motor"],
        [cells.B416, cells.D416, cells.F416, "drill_bit"],
      ] as const;
      const assemblies: Assembly[] = rows.map(
        ([length, outer_diameter, inner_diameter, tool], i) => ({
          id: String(i + 412),
          sort_order: i + 1,
          mode: "simple",
          tool,
          length,
          outer_diameter,
          inner_diameter,
        }),
      );
      const result = calculateHydraulics({
        ...inputs,
        assemblies,
        bitFt: cells.B433,
        totalFt: cells.B433,
        uniformPipe: { outer_diameter: cells.D411, inner_diameter: cells.F411 },
        sections: [
          {
            ...verticalWell.sections[0],
            bottom_md: cells.B429,
            inner_diameter: cells.D429,
          },
          {
            ...verticalWell.sections[1],
            top_md: cells.B429,
            bottom_md: cells.B429 + cells.B431,
            inner_diameter: cells.D431,
          },
          {
            ...verticalWell.sections[1],
            id: "missing",
            top_md: cells.B429 + cells.B431,
            bottom_md: cells.B433,
            inner_diameter: cells.D432,
          },
        ],
        bit: { knownTfaIn2: cells.O394, standpipePressurePsi: cells.AP16 },
      });
      expect(result.passage).toBe("blocked");
      expect(result.diagnostics).toContain("414:invalid:od");
      expect(result.diagnostics).toContain("415:blocked:passage");
      expect(result.pressureLoss.combinedPsi).toBeNull();
      expect(result.ecd.td).toBeNull();
    });
  });
}
