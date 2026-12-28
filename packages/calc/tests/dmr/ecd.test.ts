import { describe, expect, test } from "bun:test";
import {
  calculateCuttingsTransport,
  calculateEcd,
  calculateEffectiveMudWeight,
} from "../../src";
import { required } from "../fixtures/hydraulics";
import { scenarios } from "./inputs";

for (const { cells } of scenarios) {
  describe(`DMR ${cells.report}`, () => {
    test("ECD formula matches workbook TVD and loss when supplied in isolation", () => {
      for (const [depth, psi, expected] of [
        [cells.G450, cells.G444, cells.G451],
        [cells.J459, cells.G460, cells.G462],
      ] as const) {
        const result = calculateEcd({
          mudWeightPpg: cells.J431,
          verticalDepthFt: depth,
          annularLossPsi: psi,
        });
        expect(result.ecdPpg).toBeCloseTo(expected, 3);
      }
      expect(cells.G444).toBe(cells.G460);
      expect(cells.B432).toBeGreaterThan(0);
      expect(cells.D432).toBe(0);
    });

    test("concentration compares the DMR local diameter against the assembly bit OD proxy", () => {
      // BHA nominal diameter is missing. D416 is used only for this sensitivity check.
      const base = {
        annularVelocityFtMin: cells.T431,
        slipVelocityFtMin: cells.AF467,
        flowGpm: cells.H431,
        ropFtHr: cells.AP92 / 0.3048,
        lengthFt: cells.B431,
      };
      const local = calculateCuttingsTransport({
        ...base,
        bitDiameterIn: cells.D431,
      });
      const nominal = calculateCuttingsTransport({
        ...base,
        bitDiameterIn: cells.D416,
      });
      expect(local.concentrationPercent).toBeCloseTo(cells.AF470 * 100, 1);
      expect(
        required(nominal.concentrationPercent) /
          required(local.concentrationPercent),
      ).toBeCloseTo((cells.D416 / cells.D431) ** 2, 3);
      expect(nominal.ftMin).toBe(local.ftMin);
    });

    test("corrected ECD isolates the density change at fixed workbook pressure and TVD", () => {
      // Reproduce DMR's mixed references G469 and compare with the path-specific correction.
      const solids = cells.X443 * cells.BO93;
      expect(
        (cells.G457 * (100 - cells.AV433) + solids * cells.AV433) / 100,
      ).toBeCloseTo(cells.G468, 1);
      expect(
        (cells.G463 * (100 - cells.AV431) + solids * cells.AV433) / 100,
      ).toBeCloseTo(cells.G469, 1);
      for (const [depth, loss, pct] of [
        [cells.G450, cells.G444, cells.AV433],
        [cells.J459, cells.G460, cells.AV431],
      ] as const) {
        const mixture = required(
          calculateEffectiveMudWeight({
            mudWeightPpg: (cells.G393 * 231) / 1728,
            cuttingSpecificGravity: cells.X443,
            returnFt: 0,
            depthFt: depth,
            intervals: [
              {
                topFt: 0,
                bottomFt: depth,
                annular: { cuttingsTransport: { concentrationPercent: pct } },
              },
            ],
          }),
        );
        const corrected = calculateEcd({
          mudWeightPpg: mixture.effectiveMudWeightPpg,
          annularLossPsi: loss,
          verticalDepthFt: depth,
        });
        const pcf =
          cells.G393 * (1 - pct / 100) +
          (((8.33 * cells.X443 * pct) / 100 + loss / (0.052 * depth)) * 1728) /
            231;
        expect(corrected.ecdPcf).toBeCloseTo(pcf, 4);
      }
    });
  });
}
