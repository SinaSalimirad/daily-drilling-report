import { expect, test } from "bun:test";
import { pitGridSchema } from "@daily-drilling-report/validations";
import {
  changeStatus,
  create,
  inventory,
  payload,
  type Row,
  requiresMud,
  toRows,
} from "../app/pits/_lib/model";

const scope = {
  well_id: crypto.randomUUID(),
  snapshot_id: crypto.randomUUID(),
};
const mud = crypto.randomUUID();
function active(): Row {
  return {
    ...create(),
    name: "Suction pit",
    capacity: "۲۰۰",
    status: "active",
    mud,
    weight: "٧٥٫٢",
    volume: "۱۵۰",
    route: true,
  };
}

test("A copied pit gets its own key, retaining its reading without a saved ID", () => {
  const pit = { ...active(), id: crypto.randomUUID() };
  const copy = create(pit);
  expect(copy.key).not.toBe(pit.key);
  expect(copy.id).toBeUndefined();
  expect(payload(copy).reading).toEqual(payload(pit).reading);
});

test("Changing status clears incompatible mud and loop settings", () => {
  const pit = active();
  const reserve = { ...pit, ...changeStatus(pit, "reserved") };
  expect(payload(reserve).reading).toMatchObject({
    mud_id: mud,
    is_onloop: false,
  });
  const other = { ...pit, ...changeStatus(pit, "not mud") };
  expect(payload(other).reading).toMatchObject({
    mud_id: null,
    is_onloop: false,
    volume: 150,
  });
  expect(requiresMud(other)).toBe(false);
  const reconnect = { ...other, ...changeStatus(other, "active") };
  expect(payload(reconnect).reading?.is_onloop).toBeNull();
  expect(requiresMud(reconnect)).toBe(true);
  const empty = { ...pit, ...changeStatus(pit, "") };
  expect(payload(empty).reading).toBeNull();
  expect(empty.volume).toBe("");
});

test("Live storage separates non-mud fluids and counts on-loop mud once", () => {
  const pit = active();
  const reserve = {
    ...create(pit),
    ...changeStatus(pit, "reserved"),
    volume: "80",
  };
  const water = {
    ...create(pit),
    ...changeStatus(pit, "not mud"),
    capacity: "100",
    volume: "50",
  };
  const result = inventory(scope, [pit, reserve, water], [mud]);
  expect(result).toMatchObject({
    capacityBbl: 500,
    occupiedBbl: 280,
    freeBbl: 220,
    fillPercent: 56,
    accountedBbl: 230,
    activeBbl: 150,
    reserveBbl: 80,
    otherBbl: 50,
    onLoopBbl: 150,
  });
  expect(result.pits[0]).toMatchObject({ fillPercent: 75, freeBbl: 50 });
  expect(result.groups[0]).toMatchObject({
    mudId: mud,
    count: 2,
    accountedBbl: 230,
    onLoopBbl: 150,
  });
  expect(payload(pit).reading?.mud_weight).toBe(75.2);
});

test("An absent reading and an unknown connection are distinct from zero", () => {
  const [pit] = toRows({
    ...scope,
    versions: {},
    rows: [
      {
        name: "Storage",
        id: crypto.randomUUID(),
        capacity: 100,
        reading: null,
      },
    ],
  });
  const blank = inventory(scope, [pit], []);
  expect(blank.occupiedBbl).toBeNull();
  expect(blank.freeBbl).toBeNull();
  const measured = { ...pit, status: "active" as const, volume: "۰" };
  const empty = inventory(scope, [measured], []);
  expect(empty.freeBbl).toBe(100);
  expect(empty.fillPercent).toBe(0);
  expect(empty.onLoopBbl).toBeNull();
  expect(requiresMud(measured)).toBe(false);
});

test("Excess volume cannot be saved or included in inventory", () => {
  const row = { ...active(), volume: "۲۰۰٫۱" };
  const result = inventory(scope, [row], [mud]);
  expect(result.pits[0].diagnostics).toContain("invalid:over_capacity");
  expect(result.occupiedBbl).toBeNull();
  expect(
    pitGridSchema.safeParse({ ...scope, versions: {}, rows: [payload(row)] })
      .success,
  ).toBe(false);
});
