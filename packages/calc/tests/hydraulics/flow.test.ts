import { describe, expect, test } from "bun:test";
import {
  calculateFanningFrictionFactor,
  calculateHydraulics,
  calculatePowerLawRheology,
  calculatePressureLoss,
  calculateReynolds,
  calculateTriplexPump,
  classifyFlowRegime,
} from "../../src";
import { drillingWell, required } from "../fixtures/hydraulics";

const gallon = 0.003785411784;
const psi = 6894.757293168;
const inch = 0.0254;

describe("Flow and rheology", () => {
  test("pump displacement and several pipe and annular flow rates in SI", () => {
    for (const speed of [0, 20, 90, 150]) {
      const flow =
        3 * Math.PI * ((6.25 * inch) / 2) ** 2 * (12 * inch) * 0.93 * speed;
      const pump = calculateTriplexPump(12, 6.25, 93, speed);
      expect(required(pump.gpm) * gallon).toBeCloseTo(flow, 10);
      const result = calculateHydraulics({
        ...drillingWell,
        loopGpm: pump.gpm,
      });
      for (const row of required(result.intervals)) {
        const bore = row.topFt === 0 ? 12 : 8.5;
        const area = (Math.PI * (bore ** 2 - 5 ** 2) * inch ** 2) / 4;
        expect(row.annular.mSec).toBeCloseTo(flow / (60 * area), 9);
        expect(required(row.internal).mSec).toBeCloseTo(
          flow / (60 * Math.PI * (2 * inch) ** 2),
          9,
        );
        expect(required(row.volumeBbl) * 42 * gallon).toBeCloseTo(
          area * row.lengthFt * 0.3048,
          2,
        );
      }
    }
  });

  test("Reynolds and pressure drop against SI Darcy-Weisbach using four times Fanning", () => {
    for (const velocityFtMin of [60, 300, 1200]) {
      const input = {
        velocityFtMin,
        hydraulicDiameterIn: 4,
        mudWeightPpg: 10,
        effectiveViscosityCp: 40,
        flowBehaviorIndex: 0.8,
      };
      const velocity = (velocityFtMin * 0.3048) / 60;
      const density = (10 * 0.45359237) / gallon;
      const diameter = 4 * inch;
      const re = (density * velocity * diameter) / 0.04;
      const model = calculateReynolds(input);
      expect(Math.abs(required(model.reynoldsNumber) / re - 1)).toBeLessThan(
        0.000005,
      );
      const factor = required(
        calculateFanningFrictionFactor({
          ...model,
          region: "pipe",
          flowBehaviorIndex: 0.8,
        }),
      );
      const darcy = 4 * factor;
      const pressure =
        (darcy * ((1500 * 0.3048) / diameter) * density * velocity ** 2) / 2;
      const result = calculatePressureLoss({
        ...input,
        frictionFactor: factor,
        lengthFt: 1500,
      });
      expect(result.pressureLossPsi).toBeCloseTo(pressure / psi, 3);
    }
  });

  test("both flow boundaries are transitional and friction is continuous", () => {
    for (const n of [0.45, 0.75, 1]) {
      const lo = 3470 - 1370 * n,
        hi = lo + 800;
      const regime = (re: number) => classifyFlowRegime(re, n).flowRegime;
      expect([lo - 0.001, lo, hi, hi + 0.001].map(regime)).toEqual([
        "laminar",
        "transitional",
        "transitional",
        "turbulent",
      ]);
      for (const region of ["pipe", "annulus"] as const) {
        const factor = (reynoldsNumber: number) =>
          required(
            calculateFanningFrictionFactor({
              reynoldsNumber,
              region,
              flowBehaviorIndex: n,
            }),
          );
        expect(factor(lo)).toBeCloseTo((region === "pipe" ? 16 : 24) / lo, 8);
        expect(factor(lo)).toBeCloseTo(factor(lo - 0.001), 7);
        expect(factor(hi)).toBeCloseTo(factor(hi + 0.001), 7);
        expect(factor(lo + 400)).toBeCloseTo((factor(lo) + factor(hi)) / 2, 7);
      }
    }
  });

  test("two fits remain independent if the annular sample is incomplete", () => {
    const result = calculatePowerLawRheology({
      rpm_600: 60,
      rpm_300: 30,
      rpm_100: 10,
      rpm_3: null,
    });
    expect(result.np).toBe(0.9994);
    expect(result.ka).toBeNull();
    expect(result.diagnostics).toContain("missing:rpm_3");
  });
});
