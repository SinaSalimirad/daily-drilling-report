import { describe, expect, test } from "bun:test";
import {
  assemblyGridSchema,
  bitSettingsSchema,
  hydraulicsSettingsSchema,
  mudGridSchema,
  pitGridSchema,
  pumpGridSchema,
} from "@daily-drilling-report/validations";
import { readSnapshot } from "../../src/modules/snapshot/service";
import { createSnapshot } from "../fixtures/snapshot";

const grid = { well_id: crypto.randomUUID(), versions: {} };
const mud_id = crypto.randomUUID();

describe("Hydraulics input validation", () => {
  test("reject foreign owners, broken references and duplicate selected samples", () => {
    const doc = createSnapshot();
    const well_id = doc.well.id;
    expect(() => readSnapshot(doc, crypto.randomUUID())).toThrow();
    expect(() => readSnapshot({ ...doc, pumps: [] }, well_id)).toThrow();
    doc.mudProperties[0].selected_for_hydraulics = true;
    expect(() => readSnapshot(doc, well_id)).toThrow();
  });

  test("only one mud sample can be selected across all muds", () => {
    const selected = { selected_for_hydraulics: true };
    expect(
      mudGridSchema.safeParse({
        ...grid,
        rows: [{ samples: [selected] }, { samples: [selected] }],
      }).success,
    ).toBe(false);
  });

  test("settings preserve explicit zeros and reject invalid precision and calculated fields", () => {
    const settings = hydraulicsSettingsSchema.parse({
      motor_loss_psi: 0,
      rop_ft_hr: 0,
    });
    expect(settings.motor_loss_psi).toBe(0);
    expect(settings.downhole_tools_loss_psi).toBeNull();
    for (const data of [
      { motor_loss_psi: -1 },
      { rop_ft_hr: 0.00001 },
      { cutting_specific_gravity: 0 },
      { cutting_thickness_in: NaN },
      { ecd: 12 },
      { cutting_diameter_in: Infinity },
    ]) {
      expect(hydraulicsSettingsSchema.safeParse(data).success).toBe(false);
    }
  });

  test("bit requires a positive flow area or valid nozzle groups", () => {
    for (const data of [
      { diameter_in: 8.5, known_tfa_in2: 0 },
      { diameter_in: 8.5, nozzles: [{ size: 12, count: 1.5 }] },
    ])
      expect(bitSettingsSchema.safeParse(data).success).toBe(false);
  });

  test("assembly rejects bit depth beyond TD and zero tool OD", () => {
    const assembly = createSnapshot().assembly;
    expect(
      assemblyGridSchema.safeParse({
        ...assembly,
        operating: { ...assembly.operating, bit: "6000" },
      }).success,
    ).toBe(false);
    expect(
      assemblyGridSchema.safeParse({
        ...assembly,
        rows: [
          {
            id: crypto.randomUUID(),
            mode: "simple",
            tool: "other",
            length: 31,
            outer_diameter: 0,
            inner_diameter: 3,
          },
        ],
      }).success,
    ).toBe(false);
  });

  test("pits allow missing readings and enforce capacity, mud and routing rules", () => {
    const pit = { capacity: 100, reading: null };
    expect(pitGridSchema.safeParse({ ...grid, rows: [pit] }).success).toBe(
      true,
    );
    for (const reading of [
      { volume: 101, status: "active", mud_id },
      { volume: 12, status: "active" },
      { volume: 10, status: "reserved", mud_id, is_onloop: true },
      { volume: 1, status: "not mud", mud_id },
    ]) {
      expect(
        pitGridSchema.safeParse({ ...grid, rows: [{ ...pit, reading }] })
          .success,
      ).toBe(false);
    }
  });

  test("pumps allow missing readings and validate SPM, liner and efficiency", () => {
    const pump = { stroke_length: 12, reading: null };
    expect(pumpGridSchema.safeParse({ ...grid, rows: [pump] }).success).toBe(
      true,
    );
    for (const invalid of [
      { spm: -1 },
      { spm: 1.5 },
      { liner_diameter: 0 },
      { efficiency_percent: 101 },
    ]) {
      const reading = {
        liner_diameter: 6,
        efficiency_percent: 95,
        spm: 1,
        ...invalid,
      };
      expect(
        pumpGridSchema.safeParse({ ...grid, rows: [{ ...pump, reading }] })
          .success,
      ).toBe(false);
    }
  });
});
