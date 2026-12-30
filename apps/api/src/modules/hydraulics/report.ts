import { type BoreSection, calculateReport } from "@daily-drilling-report/calc";
import {
  assemblyBitDiameter,
  type SnapshotDocument,
} from "@daily-drilling-report/validations";
import { selectHydraulicsSample } from "../mud/service";

type Source = Omit<SnapshotDocument, "version" | "inventory" | "wellbores"> & {
  wellbores: readonly BoreSection[];
};

// Assembly stores optional decimal fields as strings. An empty field is not zero.
function decimal(value: string | undefined) {
  return value ? Number(value) : null;
}

export function calculateWellReport(
  source: Source,
  snapshot_id: string | null,
) {
  const { assembly, bit, pumps, pits } = source;
  const { operating, rows } = assembly;
  const sample = selectHydraulicsSample(source.mudProperties);
  const settings = source.hydraulics?.settings;
  const report = calculateReport({
    well_id: source.well.id,
    snapshot_id,
    pumps: {
      complete: true,
      masters: pumps,
      readings: source.pumpReadings.map((r) => ({
        ...r,
        snapshot_id,
        spm: r.spm ?? null,
      })),
      routes: Object.fromEntries(pumps.map((p) => [p.id, p.routed ?? null])),
      strokeUnit: "in",
      linerUnit: "in",
    },
    pits: {
      complete: true,
      masters: pits.map((p) => ({ ...p, capacity: p.capacity ?? null })),
      readings: source.pitReadings.map((r) => ({
        ...r,
        snapshot_id,
        mud_id: r.mud_id ?? null,
        volume: r.volume ?? null,
        mud_weight: r.mud_weight ?? null,
      })),
      mudIds: source.muds.map((m) => m.id),
      densityUnit: "pcf",
    },
    geometry: {
      sections: source.wellbores,
      depthUnit: "ft",
      diameterUnit: "in",
      lengthUnit: "ft",
      toolDiameterUnit: "in",
      bitFt: decimal(operating?.bit),
      totalFt: decimal(operating?.total),
      returnFt: decimal(operating?.start),
      uniformPipe: operating?.od
        ? {
            outer_diameter: decimal(operating?.od),
            inner_diameter: decimal(operating?.bore),
          }
        : null,
      assemblies: rows.map((row, index) => ({
        id: row.id,
        tool: row.tool,
        mode: row.mode,
        sort_order: index + 1,
        length: row.mode === "simple" ? row.length : null,
        outer_diameter: row.mode === "simple" ? row.outer_diameter : null,
        inner_diameter: row.mode === "simple" ? row.inner_diameter : null,
      })),
      assemblySections: rows.flatMap((row) =>
        row.mode === "simple"
          ? []
          : row.sections.map((part, index) => ({
              ...part,
              assembly_id: row.id,
              sort_order: index + 1,
            })),
      ),
      mudWeight: sample?.mudWeight,
      densityUnit: "pcf",
      rheology: sample?.rheology,
      bit: bit
        ? {
            bitDiameterIn: rows.some((row) => row.tool === "drill_bit")
              ? assemblyBitDiameter(rows)
              : bit.diameter_in,
            dischargeCoefficient: bit.discharge_coefficient,
            knownTfaIn2: bit.known_tfa_in2,
            nozzles: bit.nozzles,
            standpipePressurePsi: decimal(operating?.pressure),
          }
        : null,
      equipmentLosses: settings
        ? {
            motorPsi: settings.motor_loss_psi,
            downholeToolsPsi: settings.downhole_tools_loss_psi,
            surfaceEquipmentPsi: settings.surface_equipment_loss_psi,
          }
        : null,
      ropFtHr: settings?.rop_ft_hr,
      cuttings: settings
        ? {
            diameterIn: settings.cutting_diameter_in,
            thicknessIn: settings.cutting_thickness_in,
            specificGravity: settings.cutting_specific_gravity,
          }
        : null,
    },
  });
  const { diagnostics } = report.hydraulics;
  if (!sample) diagnostics.push("missing:hydraulics_sample");
  if (!bit) diagnostics.push("missing:bit");
  if (!settings) diagnostics.push("missing:hydraulics_settings");
  else if (settings.rop_ft_hr === null) diagnostics.push("missing:rop");
  return { ...report, sample };
}
