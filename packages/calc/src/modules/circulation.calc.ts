import {
  GALLONS_PER_BARREL,
  METERS_PER_INCH,
  MINUTES_PER_HOUR,
  VELOCITY_FACTOR,
  VOLUME_FACTOR,
} from "../constants";
import type {
  BoreInterval,
  CirculationInput,
  FrictionInput,
  HydraulicsInput,
  InsertedString,
  Passage,
  Value,
} from "../types";
import { calculateAssembly } from "./assembly.calc";
import { calculateBitHydraulics } from "./bit.calc";
import { calculateCuttingsTransport } from "./cuttings-transport.calc";
import { calculateEffectiveMudWeight, ecdAtDepth } from "./ecd.calc";
import { calculateFanningFrictionFactor } from "./friction.calc";
import { calculatePressureBalance } from "./pressure-balance.calc";
import {
  intervalPressure,
  pressureTotals,
  shoePressureLoss,
} from "./pressure-loss.internal";
import { calculateReynolds } from "./reynolds.calc";
import { calculatePowerLawRheology } from "./rheology.calc";
import { finite, magnitude, round4, sum } from "./shared";
import { calculateSlipVelocity } from "./slip-velocity.calc";
import { ppg, units } from "./units";
import {
  calculateAnnularEffectiveViscosity,
  calculatePipeEffectiveViscosity,
} from "./viscosity.calc";
import { calculateWellbore } from "./wellbore.calc";

/** Convert barrels to US gallons and divide by steady gpm. No flow means no travel time. */
function travel(bbl: Value, gpm: Value) {
  return bbl === null || gpm === null || gpm <= 0
    ? null
    : finite((GALLONS_PER_BARREL * bbl) / gpm);
}

/** Estimate single-path travel times. A blocked or unknown string permits only conditional return estimates. */
export function calculateCirculation(input: CirculationInput) {
  const diagnostics: string[] = [];
  const q = magnitude(input.loopGpm, "flow", diagnostics);
  const vi = magnitude(input.internalBbl, "internal", diagnostics);
  const va = magnitude(input.annularBbl, "annular", diagnostics);
  const vs = magnitude(input.onLoopBbl, "surface_loop", diagnostics);
  if (q === 0) diagnostics.push("zero_flow");
  if (vs === 0) diagnostics.push("unverified:empty_loop");
  const open = input.passage === "open" && vi !== null;
  const speeds = input.pumps;
  const duplicate =
    speeds && new Set(speeds.map((p) => p.id)).size !== speeds.length;
  if (duplicate) diagnostics.push("duplicate:pump");
  if (!speeds?.length) diagnostics.push("missing:pump_speeds");
  if (!open)
    diagnostics.push(
      input.passage === "blocked" ? "blocked:passage" : "unverified:passage",
    );
  function duration(volume: Value, enabled = true) {
    const minutes = enabled ? travel(volume, q) : null;
    // All routed pumps run for the same duration. Each contributes its own SPM × minutes.
    const strokes =
      (duplicate ? null : speeds)?.map((p) => {
        const valid =
          p.spm != null && Number.isSafeInteger(p.spm) && p.spm >= 0;
        return {
          id: p.id,
          strokes:
            minutes === null
              ? null
              : p.routed === false
                ? 0
                : p.routed === true && valid && p.spm != null
                  ? finite(p.spm * minutes)
                  : null,
        };
      }) ?? null;
    return {
      minutes,
      hours: minutes === null ? null : minutes / MINUTES_PER_HOUR,
      strokes,
      totalStrokes:
        minutes !== null && strokes?.length
          ? sum(strokes.map((p) => p.strokes))
          : null,
    };
  }
  // One circulation uses the inserted string and annulus. Total cycle time (TCT) also includes on-loop pits.
  const inHoleBbl = sum([vi, va]),
    tctBbl = sum([inHoleBbl, vs]);
  return {
    inHoleBbl,
    tctBbl,
    down: duration(vi, open),
    bottomsUp: duration(va),
    conditionalReturn: !open,
    inHole: duration(inHoleBbl, open),
    turnover: duration(vs),
    tct: duration(tctBbl, open),
    diagnostics,
  };
}

/** Divide flow by area. Use the same rounded field velocity for reporting and viscosity. */
function velocity(squareIn: number, q: Value) {
  const areaIn2 = (Math.PI * squareIn) / 4;
  const qSI = units.gpmToM3Sec(q);
  return {
    areaIn2,
    ftMin: q === null ? null : finite(round4((VELOCITY_FACTOR * q) / squareIn)),
    mSec: qSI === null ? null : finite(qSI / (areaIn2 * METERS_PER_INCH ** 2)),
  };
}

// Fixed equipment drops enter the pressure balance once, outside distributed friction.
function fixedLosses(
  input: HydraulicsInput,
  string: InsertedString,
  bore: BoreInterval[],
  bitPsi: Value,
) {
  const losses = new Map<string, "motor" | "bit">();
  if (string.passage === "blocked") return losses;
  const motorPsi = finite(input.equipmentLosses?.motorPsi);

  if (motorPsi !== null && motorPsi >= 0) {
    const detailedMotors = new Set<string>();
    for (const tool of input.assemblies ?? []) {
      if (tool.tool !== "mud_motor") continue;
      if (tool.mode === "detailed") detailedMotors.add(tool.id);
      else if (tool.inner_diameter == null) losses.set(tool.id, "motor");
    }
    for (const part of input.assemblySections ?? []) {
      if (detailedMotors.has(part.assembly_id) && part.inner_diameter == null)
        losses.set(part.id, "motor");
    }
  }

  const last = string.parts.at(-1);
  if (
    last &&
    last.odIn !== null &&
    bitPsi !== null &&
    input.assemblies?.some(
      (tool) => tool.id === last.assemblyId && tool.tool === "drill_bit",
    ) &&
    bore.every(
      (section) =>
        section.bottomFt <= last.topFt || section.diameterIn === last.odIn,
    )
  ) {
    losses.set(last.id, "bit");
  }
  return losses;
}

/** Intersect tool and bore boundaries so both diameters are constant on each positive overlap. */
function intersect(
  bore: BoreInterval[],
  string: InsertedString,
  losses: ReadonlyMap<string, "motor" | "bit">,
  q: Value,
  mudWeightPpg: Value,
  rheology: ReturnType<typeof calculatePowerLawRheology> | null,
  diagnostics: string[],
) {
  function flowProperties(
    region: FrictionInput["region"],
    speed: { areaIn2: Value; ftMin: Value; mSec: Value },
    diameterIn: Value,
    lengthFt: number,
    effectiveViscosityCp: Value,
    flowBehaviorIndex: Value | undefined,
  ) {
    const reynolds = calculateReynolds({
      mudWeightPpg,
      velocityFtMin: speed.ftMin,
      hydraulicDiameterIn: diameterIn,
      effectiveViscosityCp,
      flowBehaviorIndex,
    });
    const frictionFactor = calculateFanningFrictionFactor({
      region,
      reynoldsNumber: reynolds.reynoldsNumber,
      flowBehaviorIndex,
    });
    return {
      ...speed,
      effectiveViscosityCp,
      ...reynolds,
      frictionFactor,
      ...intervalPressure({
        frictionFactor,
        mudWeightPpg,
        velocityFtMin: speed.ftMin,
        hydraulicDiameterIn: diameterIn,
        lengthFt,
      }),
    };
  }
  // A fixed drop can complete the pressure path without supplying its volume.
  const pressurePathKnown =
    string.passage !== "blocked" &&
    string.parts.every((part) => part.idIn !== null || losses.has(part.id));
  const intervals = [];
  for (const b of bore) {
    for (const p of string.parts) {
      const topFt = Math.max(b.topFt, p.topFt),
        bottomFt = Math.min(b.bottomFt, p.bottomFt);
      const lengthFt = bottomFt - topFt;
      if (lengthFt <= 0) continue;
      const fixedLoss = losses.get(p.id) ?? null;
      const bitBody = fixedLoss === "bit";
      if (p.odIn === null || (!bitBody && b.diameterIn <= p.odIn)) {
        diagnostics.push(
          (p.odIn === null ? "missing:od:" : "invalid:clearance:") + p.id,
        );
        return null;
      }
      // Radial clearance is half the diameter gap. The annular capacity uses (D − OD)(D + OD) / K.
      const gap = b.diameterIn - p.odIn;
      const square = gap * (b.diameterIn + p.odIn);
      const capacityBblFt = bitBody ? null : square / VOLUME_FACTOR;
      const volumeBbl =
        capacityBblFt === null ? null : finite(capacityBblFt * lengthFt);
      const annular = bitBody
        ? { areaIn2: null, ftMin: null, mSec: null }
        : velocity(square, q);
      const id = p.idIn;
      if (bitBody)
        diagnostics.push(`pressure:bit_body_friction_excluded:${p.id}`);
      if (fixedLoss === "motor")
        diagnostics.push(`pressure:fixed_motor_loss:${p.id}`);
      const internal =
        !fixedLoss && id !== null && id > 0
          ? velocity(id ** 2, pressurePathKnown ? q : null)
          : null;
      intervals.push({
        topFt,
        bottomFt,
        lengthFt,
        partId: p.id,
        fixedLoss,
        sectionIds: b.sectionIds,
        radialClearanceIn: gap / 2,
        capacityBblFt,
        volumeBbl,
        annular: flowProperties(
          "annulus",
          annular,
          gap,
          lengthFt,
          calculateAnnularEffectiveViscosity({
            na: rheology?.na,
            ka: rheology?.ka,
            velocityFtMin: annular.ftMin,
            boreDiameterIn: b.diameterIn,
            odIn: p.odIn,
          }),
          rheology?.na,
        ),
        internal: internal
          ? flowProperties(
              "pipe",
              internal,
              id,
              lengthFt,
              calculatePipeEffectiveViscosity({
                np: rheology?.np,
                kp: rheology?.kp,
                velocityFtMin: internal.ftMin,
                idIn: id,
              }),
              rheology?.np,
            )
          : null,
        returnMinutes: travel(volumeBbl, q),
      });
    }
  }
  return intervals;
}

function reportedFlow<T extends { pressureLossPsi: Value }>(
  flow: T,
  balance: ReturnType<typeof calculatePressureBalance> | null,
) {
  const loss = flow.pressureLossPsi;
  const factor = balance?.correctionFactor;
  const actual = loss !== null && factor != null ? loss * factor : null;
  const predictedTotal = balance?.virtual.totalPsi;
  const measuredTotal = balance?.actual?.totalPsi;
  return {
    ...flow,
    pressureLossPsi: loss === null ? null : round4(loss),
    pressureLossPercent:
      loss !== null && predictedTotal
        ? round4((100 * loss) / predictedTotal)
        : null,
    actualPressureLossPsi: actual === null ? null : round4(actual),
    actualPressureLossPercent:
      actual !== null && measuredTotal
        ? round4((100 * actual) / measuredTotal)
        : null,
  };
}

/** Combine bore, inserted string and loop flow for one report. Below-bit volume stays outside the cycle. */
export function calculateHydraulics(input: HydraulicsInput) {
  const bore = calculateWellbore(input);
  const assembly = calculateAssembly({
    ...input,
    bitFt:
      input.totalFt != null &&
      input.bitFt != null &&
      input.bitFt > input.totalFt
        ? null
        : input.bitFt,
    diameterUnit: input.toolDiameterUnit,
  });
  const diagnostics = [...bore.diagnostics, ...assembly.diagnostics];
  const q = magnitude(input.loopGpm, "flow", diagnostics);
  const rheology = input.rheology
    ? calculatePowerLawRheology(input.rheology)
    : null;
  if (rheology) diagnostics.push(...rheology.diagnostics);
  let mudWeightPpg: Value = null;
  if (
    input.bit ||
    rheology ||
    input.mudWeight != null ||
    input.densityUnit != null
  ) {
    const weight = magnitude(input.mudWeight, "mud_weight", diagnostics, true);
    if (input.densityUnit == null) diagnostics.push("missing:density_unit");
    else if (weight !== null) {
      mudWeightPpg = ppg(weight, input.densityUnit);
      if (mudWeightPpg === null) diagnostics.push("invalid:density_unit");
    }
  }
  const string = assembly.inserted;
  const bit = input.bit
    ? calculateBitHydraulics({
        ...input.bit,
        flowGpm: string?.passage === "blocked" ? null : q,
        mudWeightPpg,
      })
    : null;
  if (bit) diagnostics.push(...bit.diagnostics.map((d) => `bit:${d}`));
  const intervals =
    bore.toBit && string
      ? intersect(
          bore.toBit.intervals,
          string,
          fixedLosses(
            input,
            string,
            bore.toBit.intervals,
            bit?.pressureLossPsi ?? null,
          ),
          q,
          mudWeightPpg,
          rheology,
          diagnostics,
        )
      : null;
  const annularBbl = intervals ? sum(intervals.map((i) => i.volumeBbl)) : null;
  const passage: Passage =
    string?.passage === "blocked"
      ? "blocked"
      : string?.passage === "open" && intervals
        ? "open"
        : "unknown";
  const { pipe, annulus, pressureLoss } = pressureTotals(intervals);
  const pressureBalance = input.equipmentLosses
    ? calculatePressureBalance({
        ...input.equipmentLosses,
        drillStringPsi: pipe,
        annularPsi: annulus,
        bitPsi: bit?.pressureLossPsi,
        standpipePressurePsi: input.bit?.standpipePressurePsi,
      })
    : null;
  if (pressureBalance)
    diagnostics.push(
      ...pressureBalance.diagnostics.map((d) => `pressure:${d}`),
    );

  const shoeFt = bore.toTotal
    ? bore.toTotal.shoeFt
    : (bore.toBit?.shoeFt ?? null);
  const bitFt = finite(input.bitFt);
  const atBottom = bore.toTotal && bore.toBit && bitFt === input.totalFt;
  const shoeDepth =
    shoeFt !== null && bitFt !== null && shoeFt <= bitFt && bore.toBit
      ? shoeFt
      : null;
  const shoeLoss = shoePressureLoss(intervals, shoeDepth);
  const tdDepth = atBottom ? bitFt : null;
  const atDepth = (depthFt: Value, lossPsi: Value, weightPpg = mudWeightPpg) =>
    ecdAtDepth(
      depthFt,
      finite(input.returnFt),
      weightPpg,
      passage === "blocked" ? null : lossPsi,
      pressureBalance?.correctionFactor ?? null,
    );

  // Apply the same SPP allocation to every unrounded interval.
  const reportedIntervals =
    intervals?.map((interval) => {
      const slipVelocity =
        input.cuttings && passage !== "blocked" && interval.fixedLoss !== "bit"
          ? calculateSlipVelocity({
              ...input.cuttings,
              mudWeightPpg,
              flowRegime: interval.annular.flowRegime,
              na: rheology?.na,
              ka: rheology?.ka,
            })
          : null;
      if (slipVelocity)
        diagnostics.push(
          ...slipVelocity.diagnostics.map((reason) => `slip:${reason}`),
        );
      const cuttingsTransport = slipVelocity
        ? calculateCuttingsTransport({
            annularVelocityFtMin: interval.annular.ftMin,
            slipVelocityFtMin: slipVelocity.ftMin,
            lengthFt: interval.lengthFt,
            flowGpm: q,
            bitDiameterIn: input.bit?.bitDiameterIn,
            ropFtHr: atBottom ? input.ropFtHr : null,
          })
        : null;
      if (cuttingsTransport)
        diagnostics.push(
          ...cuttingsTransport.diagnostics.map(
            (reason) => `transport:${reason}`,
          ),
        );
      return {
        ...interval,
        internal:
          interval.internal && reportedFlow(interval.internal, pressureBalance),
        annular: {
          ...reportedFlow(interval.annular, pressureBalance),
          slipVelocity,
          cuttingsTransport,
        },
      };
    }) ?? null;
  function correctedAtDepth(depthFt: Value, lossPsi: Value) {
    if (
      !atBottom ||
      depthFt === null ||
      lossPsi === null ||
      passage === "blocked"
    )
      return null;
    const mixture = calculateEffectiveMudWeight({
      mudWeightPpg,
      cuttingSpecificGravity: input.cuttings?.specificGravity,
      returnFt: input.returnFt,
      depthFt,
      intervals: reportedIntervals,
    });
    if (!mixture) return null;
    const corrected = atDepth(depthFt, lossPsi, mixture.effectiveMudWeightPpg);
    if (!corrected) return null;
    return {
      ...corrected,
      concentrationPercent: round4(mixture.concentrationPercent),
      effectiveMudWeightPpg: round4(mixture.effectiveMudWeightPpg),
    };
  }

  // Sum before rounding interval times. One stalled or unknown interval breaks the return path.
  const cuttingsMinutes = reportedIntervals?.length
    ? sum(
        reportedIntervals.map(({ lengthFt, annular }) => {
          const speed = annular.cuttingsTransport?.ftMin;
          return speed != null && speed > 0 ? lengthFt / speed : null;
        }),
      )
    : null;
  const circulation = calculateCirculation({
    ...input,
    passage,
    annularBbl,
    internalBbl: string?.internalBbl,
  });
  return {
    bore,
    assembly,
    rheology,
    bit,
    intervals: reportedIntervals,
    cuttingsTravelMinutes:
      cuttingsMinutes === null ? null : round4(cuttingsMinutes),
    ecd: { shoe: atDepth(shoeDepth, shoeLoss), td: atDepth(tdDepth, annulus) },
    correctedEcd: {
      shoe: correctedAtDepth(shoeDepth, shoeLoss),
      td: correctedAtDepth(tdDepth, annulus),
    },
    pressureLoss,
    pressureBalance,
    annularBbl,
    passage,
    circulation,
    diagnostics: [...new Set([...diagnostics, ...circulation.diagnostics])],
  };
}
