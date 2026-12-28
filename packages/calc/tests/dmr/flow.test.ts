import { describe, expect, test } from "bun:test";
import { calculateHydraulics, calculateSlipVelocity } from "../../src";
import { required, verticalWell } from "../fixtures/hydraulics";
import { scenarios } from "./inputs";

for (const { cells, inputs } of scenarios) {
  describe(`DMR ${cells.report}`, () => {
    // Replay a single measured interval with the flow used on that row.
    function segment(
      length: number,
      bore: number,
      od: number,
      id: number | null,
    ) {
      return required(
        calculateHydraulics({
          ...inputs,
          bitFt: length,
          totalFt: length,
          sections: [
            {
              ...verticalWell.sections[1],
              top_md: 0,
              bottom_md: length,
              inner_diameter: bore,
            },
          ],
          uniformPipe: { outer_diameter: od, inner_diameter: id },
        }).intervals,
      )[0];
    }

    test("DMR uses two-decimal exponents for K, calc uses four", () => {
      const result = required(calculateHydraulics(inputs).rheology);
      for (const [n, k, raw, displayed, excelK, rpm, rate] of [
        [
          result.np,
          result.kp,
          cells.O402,
          cells.J302,
          cells.O403,
          cells.E303,
          511,
        ],
        [
          result.na,
          result.ka,
          cells.O404,
          cells.J304,
          cells.O405,
          cells.E304,
          170.2,
        ],
      ] as const) {
        expect(n).toBeCloseTo(raw, 4);
        const fit = (exponent: number) =>
          (5.11 * rpm) / Math.exp(exponent * Math.log(rate));
        expect(fit(displayed)).toBeCloseTo(excelK, 8);
        expect(k).toBeCloseTo(fit(required(n)), 4);
        expect(Math.abs(required(k) - fit(raw))).toBeLessThan(
          Math.abs(excelK - fit(raw)),
        );
      }
    });

    test("reconstruct valid pipe and annulus cells before comparing the project model", () => {
      const pipe = required(
        segment(cells.B411, cells.D429, cells.D411, cells.F411).internal,
      );
      const ann = segment(cells.B431, cells.D431, cells.F431, null).annular;
      for (const [flow, v, mu, re, f, psi, gap, length, square] of [
        [
          pipe,
          cells.T411,
          cells.X411,
          cells.AB411,
          cells.AE411,
          cells.AH411,
          cells.F411,
          cells.B411,
          cells.F411 ** 2,
        ],
        [
          ann,
          cells.T431,
          cells.X431,
          cells.AB431,
          cells.AE431,
          cells.AH431,
          cells.D431 - cells.F431,
          cells.B431,
          cells.D431 ** 2 - cells.F431 ** 2,
        ],
      ] as const) {
        expect((15.467 * v * gap * cells.J431) / mu).toBeCloseTo(re, 5);
        expect((f * v * v * cells.J431 * length) / (92916 * gap)).toBeCloseTo(
          psi,
          7,
        );
        // Exact US gallon geometry, allowing rounding of the field constant.
        expect(
          Math.abs(
            required(flow.ftMin) -
              (cells.H431 * 231) / ((12 * Math.PI * square) / 4),
          ),
        ).toBeLessThan(0.002);
      }
      expect(pipe.pressureLossPsi).toBe(
        cells.report === "015" ? 579.7382 : 654.713,
      );
      expect(ann.pressureLossPsi).toBe(
        cells.report === "015" ? 8.9539 : 9.7692,
      );
      expect(ann.flowRegime).toBe(
        cells.report === "015" ? "turbulent" : "laminar",
      );
      expect(ann.reynoldsNumber).toBe(
        cells.report === "015" ? 3777.84 : 2685.1269,
      );
      expect(ann.slipVelocity?.ftMin).toBe(
        cells.report === "015" ? 8.0761 : 0.0705,
      );
      // DMR always uses the turbulent branch above 2100. Hold intermediate values fixed.
      expect(cells.AB431).toBeGreaterThan(2100);
      const legacy = calculateSlipVelocity({
        ...inputs.cuttings,
        na: cells.O404,
        ka: cells.O405,
        mudWeightPpg: cells.V458,
        flowRegime: "turbulent",
      });
      expect(legacy.ftMin).toBeCloseTo(cells.AF467, 4);
      expect(cells.T431 - cells.AF467).toBeCloseTo(cells.AF468, 7);
      expect(cells.AF468 / cells.T431).toBeCloseTo(cells.AF469, 2);
    });
  });
}
