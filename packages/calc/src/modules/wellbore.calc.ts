import { OPEN_HOLE } from "@daily-drilling-report/constants";
import { VOLUME_FACTOR } from "../constants";
import type { BoreInput, BoreInterval, Value } from "../types";
import { finite, magnitude, sum } from "./shared";
import { feet, inches } from "./units";

/** Resolve actual, accessible bore intervals in feet and inches before adding their barrel volumes. */
export function calculateWellbore(input: BoreInput) {
  const diagnostics: string[] = [];
  const start = magnitude(input.returnFt, "return", diagnostics);
  const bit = magnitude(input.bitFt, "bit", diagnostics);
  const total = magnitude(input.totalFt, "total", diagnostics);
  const sections = (input.sections ?? [])
    .filter((s) => s.well_id === input.well_id)
    .map((s) => ({
      id: s.id,
      open: s.section_type === OPEN_HOLE,
      top: feet(s.top_md, input.depthUnit),
      bottom: feet(s.bottom_md, input.depthUnit),
      diameter: inches(s.inner_diameter, input.diameterUnit),
      od: inches(s.outer_diameter, input.diameterUnit),
      hasOd: s.outer_diameter != null,
    }));
  function resolve(from: Value, to: Value) {
    const intervals: BoreInterval[] = [];
    function fail(reason: string) {
      diagnostics.push(`${reason}:${from}-${to}`);
      return null;
    }
    if (from === null || to === null) return null;
    if (from > to) return fail("invalid:depth_order");
    if (from === to) return { intervals, volumeBbl: 0, shoeFt: null };
    if (!input.sections) return fail("missing:geometry");
    // Each top or bottom can change the accessible bore. Split there to avoid double counting.
    const boundaries = new Set([from, to]);
    for (const s of sections) {
      if (
        s.top !== null &&
        s.bottom !== null &&
        (s.top < 0 || s.bottom <= s.top)
      )
        return fail(`invalid:interval:${s.id}`);
      if (
        (s.bottom !== null && s.bottom <= from) ||
        (s.top !== null && s.top >= to)
      )
        continue;
      if (s.top === null || s.bottom === null)
        return fail(`missing:boundary:${s.id}`);
      boundaries.add(Math.max(s.top, from));
      boundaries.add(Math.min(s.bottom, to));
    }
    const cuts = [...boundaries].sort((a, b) => a - b);
    let shoeFt: Value = null;
    for (let i = 1; i < cuts.length; i++) {
      const topFt = cuts[i - 1],
        bottomFt = cuts[i];
      const covering = sections.filter(
        (s) =>
          s.top !== null &&
          s.bottom !== null &&
          s.top <= topFt &&
          s.bottom >= bottomFt,
      );
      // The smallest accessible casing ID controls the flow area wherever casing covers the hole.
      const casing = covering.filter((s) => !s.open);
      const candidates = casing.length ? casing : covering;
      if (!candidates.length) return fail(`gap:${topFt}`);
      const valid = [];
      for (const s of candidates) {
        if (s.diameter === null || s.diameter <= 0)
          return fail(`invalid:bore:${s.id}`);
        if (!s.open && s.hasOd && (s.od === null || s.od <= s.diameter))
          return fail(`invalid:casing:${s.id}`);
        valid.push({ ...s, diameter: s.diameter });
      }
      valid.sort((a, b) => a.diameter - b.diameter);
      const diameterIn = valid[0].diameter;
      if (!casing.length && valid.some((s) => s.diameter !== diameterIn))
        return fail("conflict:open_hole");
      if (casing.length) {
        for (const s of valid) {
          if (s.od === null) {
            diagnostics.push(`unverified:od:${s.id}`);
            continue;
          }
          if (
            valid.some(
              (o) =>
                o !== s &&
                (o.diameter > s.diameter ||
                  (o.diameter === s.diameter && o.od !== null)) &&
                s.od !== null &&
                s.od > o.diameter,
            )
          )
            return fail(`interference:${s.id}`);
        }
      }
      const effective = valid.filter((s) => s.diameter === diameterIn);
      if (casing.length && effective.every((s) => s.bottom === bottomFt))
        shoeFt = bottomFt;
      // Circular area is πD²/4 in². The field factor converts D² into bbl/ft before multiplying by length.
      const capacityBblFt = diameterIn ** 2 / VOLUME_FACTOR;
      const lengthFt = bottomFt - topFt;
      const volumeBbl = finite(capacityBblFt * lengthFt);
      if (volumeBbl === null) return fail("invalid:volume");
      intervals.push({
        topFt,
        bottomFt,
        lengthFt,
        diameterIn,
        sectionIds: effective.map((s) => s.id),
        capacityBblFt,
        volumeBbl,
        areaIn2: (Math.PI * diameterIn ** 2) / 4,
      });
    }
    return {
      intervals,
      volumeBbl: sum(intervals.map((i) => i.volumeBbl)),
      shoeFt,
    };
  }
  // Resolve each range independently so a gap below the bit does not erase the return path.
  const toTotal = resolve(start, total);
  const invalidBit =
    bit !== null &&
    ((total !== null && bit > total) || (start !== null && bit < start));
  if (invalidBit) diagnostics.push("invalid:bit_depth");
  const toBit = invalidBit ? null : resolve(start, bit);
  const belowBit = invalidBit ? null : resolve(bit, total);
  return { toTotal, toBit, belowBit, diagnostics: [...new Set(diagnostics)] };
}
