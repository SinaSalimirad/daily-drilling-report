import {
  PIT_STATUS,
  PIT_STATUS_VALUE as STATUS,
} from "@daily-drilling-report/constants";
import type {
  DensityUnit,
  Input,
  PitResult,
  PitStatus,
  PitsInput,
  Value,
} from "../types";
import { joinInventory } from "./inventory";
import { difference, finite, magnitude, sum } from "./shared";
import { ppg, units } from "./units";

/** Occupied percentage is 100 × volume / capacity. A zero-capacity pit has no defined fill percentage. */
function fill(volume: Value, capacity: Value) {
  return capacity !== null && capacity > 0 && volume !== null
    ? finite((100 * volume) / capacity)
    : null;
}

/** Compute occupied and free barrels, fill percentage and fluid mass for one physical pit. */
export function calculatePit(
  capacity: Input,
  volume: Input,
  weight: Input,
  unit: DensityUnit,
) {
  const diagnostics: string[] = [];
  const capacityBbl = magnitude(capacity, "capacity", diagnostics);
  let volumeBbl = magnitude(volume, "volume", diagnostics);
  if (volumeBbl !== null && capacityBbl !== null && volumeBbl > capacityBbl) {
    diagnostics.push("invalid:over_capacity");
    volumeBbl = null;
  }
  const density =
    volumeBbl === 0 && weight == null
      ? null
      : magnitude(ppg(weight, unit), "density", diagnostics, volumeBbl !== 0);
  // Multiply US gallons by lb/gal, then convert pounds to metric tonnes. An empty pit has zero fluid mass.
  const gallons = units.bblToGal(volumeBbl);
  const massTonnes =
    gallons === 0 && (weight == null || density !== null)
      ? 0
      : gallons === null || density === null
        ? null
        : units.lbToTonnes(gallons * density);
  return {
    capacityBbl,
    volumeBbl,
    freeBbl: difference(capacityBbl, volumeBbl),
    fillPercent: fill(volumeBbl, capacityBbl),
    massTonnes,
    diagnostics,
  };
}

/** Sum only the selected pits. A missing reading makes the affected totals unknown. */
function totals(pits: PitResult[], complete: boolean) {
  function total(
    field: "capacityBbl" | "volumeBbl" | "massTonnes",
    status?: PitStatus,
    loop?: boolean,
  ) {
    if (!complete) return null;
    return sum(
      pits.map((p) => {
        if (status !== undefined) {
          if (p.status === null) return null;
          if (p.status !== status) return 0;
        }
        if (loop !== undefined) {
          if (p.onLoop === null) return null;
          if (p.onLoop !== loop) return 0;
        }
        return p[field];
      }),
    );
  }
  const capacityBbl = total("capacityBbl"),
    occupiedBbl = total("volumeBbl");
  const activeBbl = total("volumeBbl", STATUS.ACTIVE),
    reserveBbl = total("volumeBbl", STATUS.RESERVED);
  return {
    count: complete ? pits.length : null,
    capacityBbl,
    occupiedBbl,
    freeBbl: difference(capacityBbl, occupiedBbl),
    fillPercent: fill(occupiedBbl, capacityBbl),
    activeBbl,
    reserveBbl,
    otherBbl: total("volumeBbl", STATUS.NOT_MUD),
    onLoopBbl: total("volumeBbl", STATUS.ACTIVE, true),
    activeOffLoopBbl: total("volumeBbl", STATUS.ACTIVE, false),
    // The loop is already part of active mud. Other fluids occupy space but do not count as mud.
    accountedBbl: sum([activeBbl, reserveBbl]),
    massTonnes: total("massTonnes"),
    activeTonnes: total("massTonnes", STATUS.ACTIVE),
    reserveTonnes: total("massTonnes", STATUS.RESERVED),
    otherTonnes: total("massTonnes", STATUS.NOT_MUD),
  };
}

/** Use one reading per pit for the selected snapshot, then repeat the same totals for each mud ID. */
export function calculatePits(input: PitsInput) {
  const { rows, complete, diagnostics } = joinInventory(input, (r) => r.pit_id);
  const pits = rows.map(({ master, reading }) => {
    const id = master.id;
    const result = calculatePit(
      master.capacity,
      reading?.volume,
      reading?.mud_weight,
      input.densityUnit,
    );
    diagnostics.push(...result.diagnostics.map((d) => `${id}:${d}`));
    const raw = reading?.status;
    const status = raw != null && PIT_STATUS.includes(raw) ? raw : null;
    const onLoop =
      typeof reading?.is_onloop === "boolean" ? reading.is_onloop : null;
    if (!status) diagnostics.push(`missing:status:${id}`);
    if (!reading?.mud_id) diagnostics.push(`missing:mud:${id}`);
    if (status === STATUS.ACTIVE && onLoop === null)
      diagnostics.push(`missing:route:${id}`);
    if (status && status !== STATUS.ACTIVE && onLoop)
      diagnostics.push(`invalid:route:${id}`);
    return { id, status, onLoop, mudId: reading?.mud_id ?? null, ...result };
  });
  const ids = new Set([...(input.mudIds ?? []), ...pits.map((p) => p.mudId)]);
  const groupsComplete = complete && rows.every((row) => row.reading !== null);
  const groups = Array.from(ids, (mudId) => ({
    mudId,
    ...totals(
      pits.filter((p) => p.mudId === mudId),
      groupsComplete,
    ),
  }));
  return { pits, groups, diagnostics, ...totals(pits, complete) };
}
