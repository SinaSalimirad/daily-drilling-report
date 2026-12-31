import { calculateRheology, units } from "@daily-drilling-report/calc";
import {
  assemblyBitDiameter,
  type SnapshotDocument,
} from "@daily-drilling-report/validations";
import { calculateWellReport } from "../hydraulics/report";
import { type History, inventoryRows } from "../inventory/report";

type Header = { id: string; date: string; report_no: number };

function depth(value?: string) {
  return value ? units.ftToM(Number(value)) : null;
}

// Earlier reports supply inventory totals. Daily values come from this snapshot.
export function buildDailyReport(
  header: Header,
  doc: SnapshotDocument,
  history: History = [],
) {
  const { rows: inventory, costs } = inventoryRows(
    doc.inventory,
    doc.wellbores,
    header.date,
    history,
  );
  const { pumps, pits, hydraulics, sample } = calculateWellReport(
    doc,
    header.id,
  );
  const { bore, assembly, circulation, rheology, ecd, bit } = hydraulics;
  const operating = doc.assembly.operating;
  const muds = new Map(doc.muds.map((mud) => [mud.id, mud.mud_type]));
  const mudTypes = new Set([...muds.values()].filter(Boolean));
  const mudType = sample
    ? muds.get(sample.mud_id)
    : mudTypes.size === 1
      ? [...mudTypes][0]
      : null;
  const samples = doc.muds.flatMap((mud) =>
    doc.mudProperties
      .filter((row) => row.mud_id === mud.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((row) => {
        const { pvCp, ypLbPer100Ft2 } = calculateRheology({
          rpm_600: row.rpm_600 ?? null,
          rpm_300: row.rpm_300 ?? null,
        });
        return { ...row, mudType: mud.mud_type, pvCp, ypLbPer100Ft2 };
      }),
  );

  const parts = doc.assembly.rows.flatMap((row) => {
    const sections = row.mode === "simple" ? [row] : row.sections;
    return sections.map((section) => ({
      id: section.id,
      tool: row.tool,
      name: "name" in section ? section.name : "",
      length: units.ftToM(section.length),
      diameter: section.outer_diameter,
    }));
  });
  if (operating?.od && assembly.uniformFullFt) {
    parts.unshift({
      id: "uniform",
      tool: "drill_pipe",
      name: "",
      length: units.ftToM(assembly.uniformFullFt),
      diameter: Number(operating.od),
    });
  }
  const profile = [...doc.wellbores].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const last = profile.at(-1);
  const sections = new Map(
    profile.map((section) => [section.id, section.section_type]),
  );
  const tools = new Map(parts.map((part) => [part.id, part.tool]));
  const hasFlowData =
    doc.pumps.length > 0 && doc.pumpReadings.some((row) => row.spm != null);
  const intervals = hasFlowData
    ? (hydraulics.intervals ?? [])
        .filter((i) => i.fixedLoss !== "bit")
        .map((i) => {
          const transport = i.annular.cuttingsTransport;
          return {
            pipe: tools.get(i.partId) === "drill_pipe",
            open: i.sectionIds.some((id) => sections.get(id) === "open_hole"),
            velocity: units.ftToM(i.annular.ftMin),
            slip: units.ftToM(i.annular.slipVelocity?.ftMin),
            transport: transport?.mMin,
            efficiency: transport?.efficiencyPercent,
            concentration: transport?.concentrationPercent,
          };
        })
    : [];

  // The calculator totals an empty inventory as zero. The form distinguishes
  // an absent measurement from an explicitly recorded zero.
  const active = doc.pitReadings.some((r) => r.status === "active")
    ? pits.activeBbl
    : null;
  const reserve = doc.pitReadings.some((r) => r.status === "reserved")
    ? pits.reserveBbl
    : null;
  const other = doc.pitReadings.some((r) => r.status === "not mud")
    ? pits.otherBbl
    : null;
  const hole = bore.toTotal?.volumeBbl;
  const belowBit = bore.belowBit?.volumeBbl;
  const tcv =
    active != null && hole != null && belowBit != null
      ? active + hole - belowBit
      : null;

  return {
    date: header.date,
    reportNo: header.report_no,
    well: doc.well.name,
    section:
      last?.planned?.section_size ??
      (last?.section_type === "open_hole" ? last.inner_diameter : null),
    mudType,
    samples,
    parts,
    profile: profile.map((row) => ({
      type: row.section_type,
      diameter:
        row.section_type === "open_hole"
          ? row.inner_diameter
          : row.outer_diameter,
      depth: units.ftToM(row.bottom_md),
    })),
    bitDepth: depth(operating?.bit),
    totalDepth: depth(operating?.total),
    pressure: operating?.pressure,
    bitSetup: doc.bit && {
      type: doc.bit.bit_type,
      diameter: assemblyBitDiameter(doc.assembly.rows) ?? doc.bit.diameter_in,
      tfa: bit?.tfaIn2,
      nozzles: doc.bit.nozzles.map(({ count, size }) => ({ count, size })),
    },
    volumes: {
      hole,
      belowBit,
      active,
      reserve,
      other,
      tcv,
      string: assembly.inserted?.internalBbl,
      annulus: hydraulics.annularBbl,
    },
    pumps: pumps.pumps.map((p) => {
      const pump = doc.pumps.find((row) => row.id === p.id);
      const reading = doc.pumpReadings.find((row) => row.pump_id === p.id);
      return {
        model: pump?.model,
        stroke: pump?.stroke_length,
        liner: reading?.liner_diameter,
        efficiency: reading?.efficiency_percent,
        spm: p.spm,
        delivered: p.galPerStroke,
      };
    }),
    flow: hasFlowData ? pumps.loopGpm : null,
    bottomsUp: circulation.bottomsUp.minutes,
    strokes: circulation.bottomsUp.totalStrokes,
    cycle: doc.pitReadings.length ? circulation.tct.minutes : null,
    pits: pits.pits.map((p) => {
      const name = doc.pits.find((row) => row.id === p.id)?.name;
      const reading = doc.pitReadings.find((row) => row.pit_id === p.id);
      return {
        name: name === "untitled" ? null : name,
        status: p.status,
        weight: reading?.mud_weight,
        volume: p.volumeBbl,
        mud: p.mudId ? muds.get(p.mudId) : null,
      };
    }),
    inventory,
    costs,
    products: inventory
      .filter((row) => row.used > 0)
      .map((row) => ({
        name: row.product.name,
        size: row.product.size,
        unit: row.product.unit,
        used: row.used,
        length_m: row.product.length_m,
        width_m: row.product.width_m,
        final: row.final_stock,
        cost: row.daily_cost,
      })),
    rheology,
    bit: hasFlowData ? bit : null,
    intervals,
    shoeEcd: hasFlowData
      ? (ecd.shoe?.actual ?? ecd.shoe?.virtual)?.ecdPcf
      : null,
    tdEcd: hasFlowData ? (ecd.td?.actual ?? ecd.td?.virtual)?.ecdPcf : null,
  };
}
