import { MAX_PUMP_EFFICIENCY_PERCENT } from "@daily-drilling-report/constants";
import { CUBIC_INCHES_PER_GALLON, TRIPLEX_CYLINDERS } from "../constants";
import type { Input, PumpsInput } from "../types";
import { joinInventory } from "./inventory";
import { finite, magnitude, sum } from "./shared";
import { inches, units } from "./units";

/** Single-acting triplex output for stroke and liner dimensions in inches. */
export function calculateTriplexPump(
  strokeIn: Input,
  linerIn: Input,
  efficiencyPercent: Input,
  spm: Input,
) {
  const diagnostics: string[] = [];
  const stroke = magnitude(strokeIn, "stroke_length", diagnostics, true);
  const liner = magnitude(linerIn, "liner_diameter", diagnostics, true);
  const efficiency = magnitude(
    efficiencyPercent != null && efficiencyPercent > MAX_PUMP_EFFICIENCY_PERCENT
      ? NaN
      : efficiencyPercent,
    "efficiency_percent",
    diagnostics,
    true,
  );
  const speed = magnitude(
    spm != null && !Number.isSafeInteger(spm) ? NaN : spm,
    "spm",
    diagnostics,
  );
  // Three pistons each sweep a cylinder of volume π × liner² × stroke / 4 per stroke.
  const areaIn2 = liner === null ? null : finite((Math.PI * liner ** 2) / 4);
  const theoreticalIn3 =
    areaIn2 === null || stroke === null
      ? null
      : finite(TRIPLEX_CYLINDERS * areaIn2 * stroke);
  const theoreticalGalPerStroke =
    theoreticalIn3 === null ? null : theoreticalIn3 / CUBIC_INCHES_PER_GALLON;
  // Apply volumetric efficiency once. Multiplying delivered gal/stroke by strokes/min gives gpm.
  const galPerStroke =
    theoreticalGalPerStroke === null || efficiency === null
      ? null
      : finite((theoreticalGalPerStroke * efficiency) / 100);
  const gpm =
    galPerStroke === null || speed === null
      ? null
      : finite(galPerStroke * speed);
  return {
    areaIn2,
    theoreticalIn3,
    theoreticalGalPerStroke,
    galPerStroke,
    bblPerStroke: units.galToBbl(galPerStroke),
    spm: speed,
    gpm,
    bblMin: units.gpmToBblMin(gpm),
    diagnostics,
  };
}

/** Sum only routed pump flows. A disconnected pump can still have positive individual output. */
export function calculatePumps(input: PumpsInput) {
  const { rows, complete, diagnostics } = joinInventory(
    input,
    (r) => r.pump_id,
  );
  const pumps = rows.map(({ master, reading }) => {
    const id = master.id;
    const route = input.routes?.[id];
    const routed = typeof route === "boolean" ? route : null;
    if (routed === null) diagnostics.push(`missing:route:${id}`);
    const output = calculateTriplexPump(
      inches(master.stroke_length, input.strokeUnit),
      inches(reading?.liner_diameter, input.linerUnit),
      reading?.efficiency_percent,
      reading?.spm,
    );
    diagnostics.push(...output.diagnostics.map((d) => `${id}:${d}`));
    return {
      id,
      routed,
      ...output,
      contributionGpm:
        routed === false ? 0 : routed === true ? output.gpm : null,
    };
  });
  const loopGpm = complete ? sum(pumps.map((p) => p.contributionGpm)) : null;
  if (loopGpm === 0) diagnostics.push("zero_flow");
  const connectedCount = complete
    ? sum(pumps.map((p) => (p.routed === null ? null : Number(p.routed))))
    : null;
  const runningCount = complete
    ? sum(
        pumps.map((p) =>
          p.routed === false
            ? 0
            : p.routed === null || p.spm === null
              ? null
              : Number(p.spm > 0),
        ),
      )
    : null;
  return {
    loopGpm,
    loopBblMin: units.gpmToBblMin(loopGpm),
    connectedCount,
    runningCount,
    diagnostics,
    pumps: pumps.map((p) => ({
      ...p,
      // A percentage share is defined only for a known, positive loop flow.
      sharePercent:
        loopGpm && p.contributionGpm !== null
          ? (100 * p.contributionGpm) / loopGpm
          : null,
    })),
  };
}
