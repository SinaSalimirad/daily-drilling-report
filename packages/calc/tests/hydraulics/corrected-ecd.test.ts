import { describe, expect, test } from "bun:test";
import {
  calculateEffectiveMudWeight,
  calculateHydraulics,
  units,
} from "../../src";
import { drillingWell, required } from "../fixtures/hydraulics";

describe("Corrected ECD", () => {
  test("no new cuttings preserves all four ECD results", () => {
    const result = calculateHydraulics({ ...drillingWell, ropFtHr: 0 });
    for (const key of ["shoe", "td"] as const) {
      expect(result.correctedEcd[key]?.virtual).toEqual(
        result.ecd[key]?.virtual,
      );
      expect(result.correctedEcd[key]?.actual).toEqual(result.ecd[key]?.actual);
    }
  });

  test("no estimate without concentration", () => {
    for (const change of [
      { cuttings: null },
      { ropFtHr: null },
      { bitFt: 4000 },
      { loopGpm: 800 },
      { bit: { ...drillingWell.bit, bitDiameterIn: null } },
    ]) {
      const result = calculateHydraulics({ ...drillingWell, ...change });
      expect(result.correctedEcd).toEqual({ shoe: null, td: null });
      expect(result.ecd.shoe?.virtual.ecdPpg).toBeGreaterThan(12);
    }
  });

  test("a missing lower interval preserves the shoe", () => {
    const result = calculateHydraulics({ ...drillingWell, loopGpm: 450 });
    expect(result.correctedEcd.td).toBeNull();
    expect(result.correctedEcd.shoe?.virtual.ecdPpg).toBeGreaterThan(12);
  });

  test("uncalibrated virtual estimate is independent of equipment", () => {
    const result = calculateHydraulics({
      ...drillingWell,
      equipmentLosses: null,
    });
    expect(result.correctedEcd.td?.actual).toBeNull();
    expect(result.correctedEcd.td?.virtual).toEqual(
      calculateHydraulics(drillingWell).correctedEcd.td?.virtual,
    );
  });

  test("pcf and ppg input agree", () => {
    expect(
      calculateHydraulics({
        ...drillingWell,
        mudWeight: units.ppgToPcf(12),
        densityUnit: "pcf",
      }).correctedEcd,
    ).toEqual(calculateHydraulics(drillingWell).correctedEcd);
  });

  test("interval weighting keeps both pressure allocations intact", () => {
    const result = calculateHydraulics(drillingWell);
    for (const key of ["shoe", "td"] as const) {
      const corrected = required(result.correctedEcd[key]);
      const pct = key === "shoe" ? 0.7882 : (0.7882 * 3 + 0.8373 * 2) / 5;
      expect(corrected.concentrationPercent).toBeCloseTo(pct, 4);
      const density = 12 + ((2.5 * 8.33 - 12) * pct) / 100;
      expect(corrected.effectiveMudWeightPpg).toBeCloseTo(density, 4);
      for (const kind of ["virtual", "actual"] as const) {
        const psi = required(result.ecd[key]?.[kind]?.annularLossPsi);
        expect(required(corrected[kind]).annularLossPsi).toBe(psi);
        const expected = density + psi / (0.052 * corrected.verticalDepthFt);
        expect(required(corrected[kind]).ecdPpg).toBeCloseTo(expected, 4);
        expect(required(corrected[kind]).ecdPcf).toBeCloseTo(
          (expected * 1728) / 231,
          4,
        );
      }
    }
  });
});

describe("Effective mud weight", () => {
  const row = (
    topFt: number,
    bottomFt: number,
    concentrationPercent: number | null,
  ) => ({
    topFt,
    bottomFt,
    annular: { cuttingsTransport: { concentrationPercent } },
  });
  const args = {
    returnFt: 1000,
    depthFt: 5000,
    mudWeightPpg: 10,
    cuttingSpecificGravity: 2,
    intervals: [row(1000, 2000, 1), row(2000, 6000, 5)],
  };

  test("uses return level and stops at requested depth", () => {
    expect(calculateEffectiveMudWeight(args)?.concentrationPercent).toBe(4);
    expect(
      calculateEffectiveMudWeight(args)?.effectiveMudWeightPpg,
    ).toBeCloseTo(10.2664, 8);
  });

  test("rejects gaps, overlaps and incomplete or invalid data", () => {
    for (const bad of [
      row(2100, 5000, 2),
      row(1900, 5000, 2),
      row(2000, 4000, 2),
      row(2000, 5000, null),
      row(2000, 5000, 101),
      row(2000, 5000, -1),
    ]) {
      expect(
        calculateEffectiveMudWeight({
          ...args,
          intervals: [args.intervals[0], bad],
        }),
      ).toBeNull();
    }
  });
});
