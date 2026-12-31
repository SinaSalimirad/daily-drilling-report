import type { CurrentWell } from "@daily-drilling-report/db";
import {
  snapshotDocumentSchema,
  type WellboreGrid,
  type WellboreRecord,
} from "@daily-drilling-report/validations";
import { serializeAssembly } from "../assembly/service";
import { toResponse } from "../wellbore/service";

export class ReportConflict extends Error {}

export function buildDocument(source: CurrentWell) {
  const ids = new Map<string, string>();
  function copyId(id: string) {
    const next = ids.get(id) ?? crypto.randomUUID();
    ids.set(id, next);
    return next;
  }
  function copy<
    T extends {
      id: string;
      created_at: Date;
      updated_at: Date;
      snapshot_id?: string | null;
    },
  >({ created_at, updated_at, snapshot_id, id, ...fields }: T) {
    return { ...fields, id: copyId(id) };
  }
  const { well, bit } = source;
  const assembly = serializeAssembly({ well_id: well.id }, source.assembly);
  if (assembly.operating?.specs) {
    assembly.operating.specs = Object.fromEntries(
      Object.entries(assembly.operating.specs).map(([id, spec]) => [
        id === "uniform" ? id : copyId(id),
        spec,
      ]),
    );
  }
  return snapshotDocumentSchema.parse({
    version: 1,
    hydraulics: source.hydraulics
      ? { ...source.hydraulics, revision: crypto.randomUUID() }
      : null,
    bit: bit
      ? {
          ...bit,
          id: copyId(bit.id),
          revision: crypto.randomUUID(),
          nozzles: bit.nozzles.map((group) => ({
            ...group,
            id: copyId(group.id),
          })),
        }
      : null,
    well,
    assembly: {
      ...assembly,
      revision: crypto.randomUUID(),
      rows: assembly.rows.map((row) => ({
        ...row,
        id: copyId(row.id),
        ...(row.mode === "detailed"
          ? {
              sections: row.sections.map((part) => ({
                ...part,
                id: copyId(part.id),
              })),
            }
          : {}),
      })),
    },
    wellbores: source.wellbores.map(toResponse).map((row) => {
      const planned = row.planned
        ? { ...row.planned, id: copyId(row.planned.id) }
        : null;
      return {
        ...row,
        id: copyId(row.id),
        source_id: row.id,
        planned,
        planned_wellbore_id: planned?.id ?? null,
      };
    }),
    pumps: source.pumps.map((row) => ({
      ...copy(row),
      revision: crypto.randomUUID(),
    })),
    pits: source.pits.map((row) => ({
      ...copy(row),
      revision: crypto.randomUUID(),
    })),
    muds: source.muds.map((row) => ({
      ...copy(row),
      revision: crypto.randomUUID(),
    })),
    pumpReadings: source.pumpReadings.map((row) => ({
      ...copy(row),
      pump_id: copyId(row.pump_id),
    })),
    pitReadings: source.pitReadings.map((row) => ({
      ...copy(row),
      pit_id: copyId(row.pit_id),
      mud_id: row.mud_id ? copyId(row.mud_id) : null,
    })),
    mudProperties: source.mudProperties.map((row) => ({
      ...copy(row),
      mud_id: copyId(row.mud_id),
    })),
    inventory: source.stock.map(({ item, product }) => ({
      id: copyId(item.id),
      product_id: product.id,
      initial: item.initial,
      received: item.received,
      returned: item.returned,
      used: item.used,
      product: {
        ...copy(product),
        metadata: source.metadata
          .filter((row) => row.product_id === product.id)
          .map(({ id, origin, price }) => ({ id: copyId(id), origin, price })),
      },
    })),
  });
}

export function editSections(
  previous: WellboreRecord[],
  { versions, rows, well_id }: WellboreGrid,
) {
  if (
    previous.length !== Object.keys(versions).length ||
    previous.some((row) => versions[row.id] !== row.updated_at)
  )
    throw new ReportConflict();
  const old = new Map(previous.map((row) => [row.id, row]));
  return rows.map(({ id, planned, ...fields }, index) => {
    const prior = id ? old.get(id) : undefined;
    const updated_at = new Date(
      Math.max(Date.now(), prior ? Date.parse(prior.updated_at) + 1 : 0),
    ).toISOString();
    const plan =
      planned === undefined
        ? (prior?.planned ?? null)
        : planned === null
          ? null
          : {
              section_size: null,
              casing_size: null,
              section_td: null,
              ...prior?.planned,
              ...planned,
              id: crypto.randomUUID(),
              created_at: updated_at,
              updated_at,
            };
    return {
      top_md: null,
      bottom_md: null,
      inner_diameter: null,
      outer_diameter: null,
      linear_weight: null,
      grade: null,
      ...prior,
      ...fields,
      id: id ?? crypto.randomUUID(),
      well_id,
      sort_order: index + 1,
      planned: plan,
      planned_wellbore_id: plan?.id ?? null,
      created_at: prior?.created_at ?? updated_at,
      updated_at,
    };
  });
}
