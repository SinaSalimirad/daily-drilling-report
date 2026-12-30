import { expect, test } from "bun:test";
import { mudGridSchema } from "@daily-drilling-report/validations";
import {
  createMud,
  createSample,
  payload,
  sampleValues,
  toMuds,
} from "../app/mud/_lib/model";

test("A system without measurements can be saved without a sample", () => {
  const row = { ...createMud(), type: "Bentonite Mud" as const };
  const result = mudGridSchema.parse({
    well_id: crypto.randomUUID(),
    versions: {},
    rows: [payload(row)],
  });
  expect(result.rows[0].samples).toEqual([]);
});

test("Persian and Arabic readings preserve zero, decimal precision, and missing values", () => {
  const readings = sampleValues({
    depth: "۱۲۰۰٫۵",
    flowline_temp: "-٣٫٢",
    mud_weight: "٧۵.٢٥",
    rpm_3: "۰",
    pom: "۰٫۱۲۳",
    chlorides: "",
  });
  expect(readings).toMatchObject({
    depth: 1200.5,
    flowline_temp: -3.2,
    mud_weight: 75.25,
    rpm_3: 0,
    pom: 0.123,
    chlorides: null,
    gel_10_min: null,
  });
  expect(sampleValues({ depth: "۱٫۲٫۳" }).depth).toBeNaN();
});

test("Copying a saved system preserves readings and clears IDs and hydraulics selection", () => {
  const [row] = toMuds({
    well_id: crypto.randomUUID(),
    versions: {},
    rows: [
      {
        id: crypto.randomUUID(),
        mud_type: "KCl/Salt Mud",
        samples: [
          {
            id: crypto.randomUUID(),
            selected_for_hydraulics: true,
            depth: 1500,
            rpm_600: 50,
            gel_10_sec: 5,
            electrical_stability: 120,
          },
        ],
      },
    ],
  });
  const copy = createMud(row);
  expect(copy.key).not.toBe(row.key);
  expect(copy.id).toBeUndefined();
  expect(copy.type).toBe(row.type);
  for (const sample of [copy.samples[0], createSample(row.samples[0])]) {
    expect(sample.key).not.toBe(row.samples[0].key);
    expect(sample.id).toBeUndefined();
    expect(sample.selected).toBe(false);
    expect(sampleValues(sample)).toEqual(sampleValues(row.samples[0]));
  }
  expect(row.samples[0].selected).toBe(true);
});
