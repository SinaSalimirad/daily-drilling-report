import { describe, expect, test } from "bun:test";
import {
  calculateHydraulics,
  calculateSlipVelocity,
  classifyFlowRegime,
} from "../../src";
import { required, verticalWell } from "../fixtures/hydraulics";

const cuttings = { diameterIn: 0.03, thicknessIn: 0.02, specificGravity: 2.5 };
const turbulent = {
  ...cuttings,
  na: 0.5552,
  ka: 4.0291,
  mudWeightPpg: 17.51,
  ...classifyFlowRegime(3878.7761, 0.5552),
};
const laminar = {
  ...cuttings,
  na: 0.5413,
  ka: 6.3787,
  mudWeightPpg: 17.64,
  ...classifyFlowRegime(2655.0506, 0.5413),
};

describe("Slip velocity", () => {
  test("DMR 015 uses the turbulent branch", () =>
    expect(calculateSlipVelocity(turbulent)).toEqual({
      ftMin: 8.0793,
      mMin: 2.4626,
      diagnostics: [],
    }));

  test("DMR 016 distinguishes the power-law regime from the Excel cutoff", () => {
    expect(calculateSlipVelocity(laminar).ftMin).toBe(0.0702);
    expect(
      calculateSlipVelocity({ ...laminar, flowRegime: "turbulent" }).ftMin,
    ).toBe(7.89);
  });

  test("high particle shear uses the turbulent correlation", () =>
    expect(calculateSlipVelocity({ ...laminar, ka: 0.001 }).ftMin).toBe(7.89));

  test("equal densities produce no settling", () =>
    expect(
      calculateSlipVelocity({ ...turbulent, mudWeightPpg: 20.825 }).ftMin,
    ).toBe(0));

  test("lighter cuttings return a diagnostic", () =>
    expect(
      calculateSlipVelocity({ ...turbulent, specificGravity: 1.6 }).diagnostics,
    ).toContain("cuttings_lighter_than_mud"));

  test("invalid thickness prevents a slip estimate", () => {
    for (const v of [0, null, NaN, Infinity, -1])
      expect(
        calculateSlipVelocity({ ...laminar, thicknessIn: v }).ftMin,
      ).toBeNull();
  });

  test("each interval uses its own flow regime", () => {
    const input = { ...verticalWell, loopGpm: 500 };
    const result = calculateHydraulics({ ...input, cuttings });
    const old = calculateHydraulics(input);
    expect(result.ecd).toEqual(old.ecd);
    expect(result.pressureLoss).toEqual(old.pressureLoss);
    const [x, y] = required(result.intervals).map(
      (i) => required(i.annular.slipVelocity).ftMin,
    );
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(required(x));
  });

  test("transitional flow affects only its own interval", () => {
    const result = calculateHydraulics({
      ...verticalWell,
      cuttings,
      loopGpm: 800,
    });
    expect(
      required(result.intervals?.[0].annular.slipVelocity).ftMin,
    ).toBeNull();
    expect(result.diagnostics).toContain("slip:unsupported:transitional_flow");
    expect(
      required(result.intervals?.[1].annular.slipVelocity).ftMin,
    ).toBeGreaterThan(0);
  });

  test("a blocked string cannot transport cuttings", () =>
    expect(
      calculateHydraulics({
        ...verticalWell,
        cuttings,
        uniformPipe: { outer_diameter: 5, inner_diameter: 0 },
      }).intervals?.[0].annular.slipVelocity,
    ).toBeNull());

  test("analytical particle shear boundary does not collapse slip to zero", () => {
    const input = {
      diameterIn: 1,
      thicknessIn: 1,
      mudWeightPpg: 16,
      specificGravity: 2,
      na: 1,
      flowRegime: "laminar" as const,
    };
    const stress = 7.9 * Math.sqrt(16.66 - 16);
    const boundary = 186 / 4;
    const high = (16.62 * stress) / 4;
    expect(
      calculateSlipVelocity({ ...input, ka: stress / boundary }).ftMin,
    ).toBeCloseTo(high, 4);
    expect(calculateSlipVelocity({ ...input, ka: stress }).ftMin).toBeCloseTo(
      (1.22 * stress) / 2,
      4,
    );
  });
});
