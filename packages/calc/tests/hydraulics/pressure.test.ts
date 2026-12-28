import { describe, expect, test } from "bun:test";
import {
  calculateBitHydraulics,
  calculateEcd,
  calculateHydraulics,
  calculatePressureBalance,
} from "../../src";
import { drillingWell, required } from "../fixtures/hydraulics";

const gallon = 0.003785411784;
const psi = 6894.757293168;
const inch = 0.0254;

describe("Bit and system pressure", () => {
  test("mixed nozzles, area override, jet velocity and dynamic pressure", () => {
    const input = {
      mudWeightPpg: 12,
      flowGpm: 450,
      bitDiameterIn: 8.5,
      dischargeCoefficient: 0.95,
      nozzles: [
        { size: 12, count: 2 },
        { size: 14, count: 1 },
      ],
      standpipePressurePsi: 2500,
    };
    const result = calculateBitHydraulics(input);
    const area = (Math.PI * (2 * 12 ** 2 + 14 ** 2)) / (4 * 32 ** 2);
    const jet = (450 * gallon) / 60 / (area * inch ** 2);
    const loss = (((12 * 0.45359237) / gallon) * (jet / 0.95) ** 2) / 2 / psi;
    expect(result.tfaIn2).toBeCloseTo(area, 8);
    expect(
      Math.abs((required(result.jetVelocityFtSec) * 0.3048) / jet - 1),
    ).toBeLessThan(0.001);
    expect(Math.abs(required(result.pressureLossPsi) / loss - 1)).toBeLessThan(
      0.001,
    );
    expect(result.hsi).toBeCloseTo(
      required(result.bitHhp) / ((Math.PI * 8.5 ** 2) / 4),
      3,
    );
    expect(
      calculateBitHydraulics({ ...input, knownTfaIn2: area * 2 })
        .pressureLossPsi,
    ).toBeCloseTo(required(result.pressureLossPsi) / 4, 3);
    expect(
      calculateBitHydraulics({ ...input, knownTfaIn2: 0 }).pressureLossPsi,
    ).toBeNull();
  });

  test("SPP scales only the friction budget, including zero vs unknown inputs", () => {
    const input = {
      motorPsi: 200,
      downholeToolsPsi: 0,
      surfaceEquipmentPsi: 100,
      bitPsi: 500,
      drillStringPsi: 600,
      annularPsi: 200,
      standpipePressurePsi: 2000,
    };
    const result = calculatePressureBalance(input);
    expect(result.virtual.totalPsi).toBe(1600);
    expect(result.correctionFactor).toBe(1.5);
    expect(result.actual).toMatchObject({
      totalPsi: 2000,
      drillStringPsi: 900,
      annularPsi: 300,
      motorPsi: 200,
      bitPsi: 500,
    });
    expect(
      Object.values(required(result.actual).percentages).reduce<number>(
        (sum, x) => sum + required(x),
        0,
      ),
    ).toBe(100);
    for (const change of [
      { motorPsi: null },
      { standpipePressurePsi: 799 },
      { standpipePressurePsi: 800 },
      { annularPsi: null },
    ]) {
      expect(
        calculatePressureBalance({ ...input, ...change }).actual,
      ).toBeNull();
    }
  });

  test("known analytical ECD and off-bottom geometry", () => {
    const base = {
      mudWeightPpg: 10,
      annularLossPsi: 260,
      verticalDepthFt: 5000,
    };
    expect(calculateEcd(base)).toEqual({ ecdPpg: 11, ecdPcf: 82.2857 });
    expect(calculateEcd({ ...base, annularLossPsi: 0 }).ecdPpg).toBe(10);
    expect(calculateEcd({ ...base, verticalDepthFt: 0 }).ecdPpg).toBeNull();
    const result = calculateHydraulics({
      ...drillingWell,
      returnFt: 1000,
      bitFt: 4000,
    });
    expect(result.ecd.shoe?.verticalDepthFt).toBe(2000);
    expect(result.ecd.td).toBeNull();
    expect(
      calculateHydraulics({ ...drillingWell, bitFt: 2000 }).ecd.shoe,
    ).toBeNull();
  });
});
