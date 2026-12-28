import { describe, expect, test } from "bun:test";
import {
  type Assembly,
  calculateHydraulics,
  type HydraulicsInput,
} from "../../src";
import { drillingWell, required } from "../fixtures/hydraulics";

const bit: Assembly = {
  id: "bit",
  mode: "simple",
  tool: "drill_bit",
  sort_order: 2,
  length: 1,
  outer_diameter: 8.5,
  inner_diameter: 2,
};
const motor: Assembly = {
  ...bit,
  id: "motor",
  tool: "mud_motor",
  sort_order: 1,
  length: 60,
  outer_diameter: 6.75,
  inner_diameter: null,
};
const run = (assemblies: Assembly[], opts: Partial<HydraulicsInput> = {}) =>
  calculateHydraulics({ ...drillingWell, assemblies, ...opts });

describe("Assembly pressure losses", () => {
  test("zero ID remains blocked", () => {
    const result = run([{ ...motor, inner_diameter: 0 }]);
    expect(result.passage).toBe("blocked");
    expect(result.pressureBalance?.actual).toBeNull();
  });

  test("unrelated missing bore cannot be inferred from motor loss", () => {
    const result = run([{ ...motor, tool: "drill_collar" }]);
    expect(result.pressureLoss.drillStringPsi).toBeNull();
    expect(result.pressureBalance?.actual).toBeNull();
  });

  test("no clearance exception for oversized bit, intermediate bit or collar", () => {
    for (const rows of [
      [{ ...bit, outer_diameter: 8.6 }],
      [{ ...bit, sort_order: 0 }, motor],
      [{ ...bit, tool: "drill_collar" }],
    ] satisfies Assembly[][]) {
      const result = run(rows);
      expect(result.pressureLoss.annularPsi).toBeNull();
      expect(result.ecd.td?.virtual.ecdPpg).toBeNull();
    }
  });

  test("missing motor pressure is unknown", () => {
    const result = run([motor], {
      equipmentLosses: { ...drillingWell.equipmentLosses, motorPsi: null },
    });
    expect(result.pressureBalance?.actual).toBeNull();
    expect(result.pressureLoss.drillStringPsi).toBeNull();
  });

  test("fixed motor pressure included once without inventing internal volume", () => {
    const result = run([motor]);
    expect(result.pressureBalance?.actual?.annularPsi).toBeGreaterThan(0);
    expect(result.pressureBalance?.virtual.motorPsi).toBe(200);
    expect(result.pressureLoss.drillStringPsi).toBe(
      required(result.intervals?.[0].internal?.pressureLossPsi) +
        required(result.intervals?.[1].internal?.pressureLossPsi),
    );
    expect(result.assembly.inserted?.internalBbl).toBeNull();
    expect(result.circulation.down.minutes).toBeNull();
    expect(result.circulation.bottomsUp.minutes).toBeGreaterThan(0);
    expect(required(result.intervals?.at(-1)).internal).toBeNull();
  });

  test("multiple motor intervals still use a single fixed loss", () => {
    const result = run([{ ...motor, mode: "detailed" }], {
      assemblySections: [
        { ...motor, id: "m1", assembly_id: "motor", length: 100 },
        {
          ...motor,
          id: "m2",
          assembly_id: "motor",
          sort_order: 2,
          length: 2200,
        },
      ],
    });
    expect(result.pressureBalance?.actual?.annularPsi).toBeGreaterThan(0);
    expect(result.pressureBalance?.virtual.motorPsi).toBe(200);
    expect(result.pressureLoss.drillStringPsi).toBe(
      required(result.intervals?.[0].internal?.pressureLossPsi),
    );
    expect(result.pressureBalance?.virtual.totalPsi).toBeCloseTo(
      required(result.pressureLoss.combinedPsi) +
        required(result.bit?.pressureLossPsi) +
        270,
      3,
    );
  });

  test("invalid ID is not a missing ID", () => {
    for (const id of [NaN, -1, 7]) {
      const result = run([{ ...motor, inner_diameter: id }]);
      expect(result.pressureLoss.drillStringPsi).toBeNull();
    }
  });

  test("terminal gauge bit is represented by nozzle loss once", () => {
    const result = run([bit]);
    const shorter = run([], { bitFt: 4999 });
    const body = required(result.intervals?.at(-1));
    expect(body.topFt).toBe(4999);
    expect(body.bottomFt).toBe(5000);
    expect(body.fixedLoss).toBe("bit");
    expect(body.volumeBbl).toBeNull();
    expect(body.annular.ftMin).toBeNull();
    expect(result.annularBbl).toBeNull();
    expect(result.circulation.bottomsUp.minutes).toBeNull();
    expect(result.cuttingsTravelMinutes).toBeNull();
    expect(result.correctedEcd.td).toBeNull();
    expect(result.correctedEcd.shoe?.virtual.ecdPpg).toBeGreaterThan(12);
    expect(result.pressureLoss).toEqual(shorter.pressureLoss);
    expect(result.pressureBalance).toEqual(shorter.pressureBalance);
    expect(result.ecd.td?.actual?.ecdPpg).toBeGreaterThan(12);
    expect(result.diagnostics).toContain(
      "pressure:bit_body_friction_excluded:bit",
    );
  });

  test("no calculable nozzle pressure prevents approximation", () => {
    for (const data of [null, { bitDiameterIn: 8.5 }, { knownTfaIn2: 0 }]) {
      const result = run([bit], { bit: data });
      expect(result.intervals).toBeNull();
      expect(result.diagnostics).toContain("invalid:clearance:bit");
    }
  });

  test("detailed terminal bit with motor and unknown internal volume", () => {
    const result = run([motor, { ...bit, mode: "detailed" }], {
      assemblySections: [
        { ...bit, id: "tip", assembly_id: "bit", inner_diameter: null },
      ],
    });
    expect(required(result.intervals?.at(-1)).fixedLoss).toBe("bit");
    expect(result.ecd.td?.actual?.ecdPpg).toBeGreaterThan(12);
    expect(result.pressureBalance?.virtual.totalPsi).toBeCloseTo(
      required(result.pressureLoss.combinedPsi) +
        required(result.bit?.pressureLossPsi) +
        270,
      3,
    );
    expect(result.circulation.down.minutes).toBeNull();
  });

  test("positive clearance retains ordinary interval", () => {
    const result = run([{ ...bit, outer_diameter: 8.25 }]);
    expect(required(result.intervals?.at(-1)).fixedLoss).toBeNull();
    expect(
      required(result.intervals?.at(-1)).annular.pressureLossPsi,
    ).toBeGreaterThan(0);
  });
});
