import { describe, expect, test } from "bun:test";
import { calculateCuttingsTransport, calculateHydraulics } from "../../src";
import { required, verticalWell } from "../fixtures/hydraulics";

const base = {
  annularVelocityFtMin: 202,
  slipVelocityFtMin: 8.0793,
  lengthFt: 630,
  flowGpm: 419.045584100396,
  ropFtHr: 5 / 0.3048,
  bitDiameterIn: 26 / 3,
};
const input = {
  ...verticalWell,
  cuttings: { diameterIn: 0.03, thicknessIn: 0.02, specificGravity: 2.5 },
  bit: { bitDiameterIn: 8.5 },
  ropFtHr: 20,
  loopGpm: 500,
};

describe("Cuttings transport", () => {
  test("DMR 015 reference with unrounded transport efficiency", () => {
    const result = calculateCuttingsTransport(base);
    expect(result.ftMin).toBe(193.9207);
    expect(result.mMin).toBe(59.107);
    expect(result.efficiencyPercent).toBe(96.0003);
    expect(result.travelMinutes).toBe(3.2488);
  });

  test("zero slip permits full transport", () => {
    const result = calculateCuttingsTransport({
      ...base,
      slipVelocityFtMin: 0,
    });
    expect(result.ftMin).toBe(202);
    expect(result.efficiencyPercent).toBe(100);
  });

  test("missing slip stays unknown", () => {
    const result = calculateCuttingsTransport({
      ...base,
      slipVelocityFtMin: null,
    });
    expect(result.ftMin).toBeNull();
    expect(result.travelMinutes).toBeNull();
  });

  test("the circulation results are independent of cuttings", () => {
    const result = calculateHydraulics(input);
    const old = calculateHydraulics({ ...input, cuttings: null });
    expect(result.pressureLoss).toEqual(old.pressureLoss);
    expect(result.ecd).toEqual(old.ecd);
    expect(result.circulation).toEqual(old.circulation);
  });

  test("stalled or sinking cuttings cannot arrive at the surface", () => {
    for (const slip of [202, 303]) {
      const result = calculateCuttingsTransport({
        ...base,
        slipVelocityFtMin: slip,
      });
      expect(result.ftMin).toBe(202 - slip);
      expect(result.efficiencyPercent).toBe(slip === 202 ? 0 : -50);
      expect(result.travelMinutes).toBeNull();
      expect(result.diagnostics).toContain("no_upward_transport");
    }
  });

  test("no circulation leaves efficiency undefined", () => {
    const result = calculateCuttingsTransport({
      ...base,
      annularVelocityFtMin: 0,
    });
    expect(result.ftMin).toBe(-8.0793);
    expect(result.efficiencyPercent).toBeNull();
    expect(result.travelMinutes).toBeNull();
  });

  test("volume percent and missing inputs", () => {
    expect(calculateCuttingsTransport(base).concentrationPercent).toBe(0.2082);
    for (const change of [
      { ropFtHr: null },
      { ropFtHr: -1 },
      { flowGpm: 0 },
      { bitDiameterIn: null },
      { slipVelocityFtMin: 203 },
      { slipVelocityFtMin: 202 },
    ]) {
      expect(
        calculateCuttingsTransport({ ...base, ...change }).concentrationPercent,
      ).toBeNull();
    }
    expect(
      calculateCuttingsTransport({ ...base, ropFtHr: 0 }).concentrationPercent,
    ).toBe(0);
    expect(
      calculateCuttingsTransport({ ...base, ropFtHr: 1e6 }).diagnostics,
    ).toContain("invalid:cuttings_concentration");
  });

  test("constant nominal diameter, local efficiency, full path travel", () => {
    const result = calculateHydraulics(input);
    let total = 0;
    expect(result.intervals?.length).toBe(2);
    for (const i of required(result.intervals)) {
      const t = required(i.annular.cuttingsTransport);
      expect(t.concentrationPercent).toBeCloseTo(
        (20 * 8.5 ** 2) / (14.71 * (required(t.efficiencyPercent) / 100) * 500),
        4,
      );
      total += i.lengthFt / required(t.ftMin);
    }
    expect(result.cuttingsTravelMinutes).toBe(Number(total.toFixed(4)));
  });

  test("above TD", () => {
    const result = calculateHydraulics({ ...input, bitFt: 4000 });
    expect(result.cuttingsTravelMinutes).toBeGreaterThan(0);
    for (const i of required(result.intervals))
      expect(
        required(i.annular.cuttingsTransport).concentrationPercent,
      ).toBeNull();
  });

  test("one unknown interval prevents a total", () => {
    const result = calculateHydraulics({ ...input, loopGpm: 800 });
    expect(result.cuttingsTravelMinutes).toBeNull();
    expect(
      required(result.intervals?.[1].annular.cuttingsTransport).travelMinutes,
    ).toBeGreaterThan(0);
  });

  test("no cuttings input", () => {
    const result = calculateHydraulics(verticalWell);
    expect(result.cuttingsTravelMinutes).toBeNull();
    expect(required(result.intervals)[0].annular.cuttingsTransport).toBeNull();
  });

  test("volumetric concentration from drilled volume, independent of casing size", () => {
    const result = calculateCuttingsTransport({
      annularVelocityFtMin: 200,
      slipVelocityFtMin: 50,
      lengthFt: 300,
      flowGpm: 400,
      ropFtHr: 120,
      bitDiameterIn: 8.5,
    });
    const gallon = 0.003785411784;
    const inch = 0.0254;
    const drilled = (Math.PI * ((8.5 * inch) / 2) ** 2 * 120 * 0.3048) / 60;
    expect(result.travelMinutes).toBe(2);
    expect(result.efficiencyPercent).toBe(75);
    expect(
      Math.abs(
        required(result.concentrationPercent) -
          (100 * drilled) / (0.75 * 400 * gallon),
      ),
    ).toBeLessThan(0.001);
  });
});
