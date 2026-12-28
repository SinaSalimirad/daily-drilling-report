import { pumpRepository, snapshotRepository } from "@daily-drilling-report/db";
import type {
  PumpGrid,
  PumpQuery,
  PumpResponse,
  SnapshotDocument,
} from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";

export class PumpNotFound extends Error {}
export class PumpConflict extends Error {}
type State = Pick<SnapshotDocument, "pumps" | "pumpReadings">;

function indexReadings(state: State) {
  const readings = new Map(state.pumpReadings.map((row) => [row.pump_id, row]));
  if (readings.size !== state.pumpReadings.length)
    throw new PumpConflict("Multiple readings exist for the same pump.");
  return readings;
}

function serialize(
  { well_id, snapshot_id }: PumpQuery,
  state: State,
): PumpResponse {
  const readings = indexReadings(state);
  return {
    well_id,
    snapshot_id,
    // A legacy snapshot's own pump ID is its first revision.
    versions: Object.fromEntries(
      state.pumps.map((row) => [row.id, row.revision ?? row.id]),
    ),
    rows: state.pumps.map(({ id, model, stroke_length, routed }) => {
      const reading = readings.get(id);
      return {
        id,
        model: model ?? null,
        stroke_length,
        routed: routed ?? null,
        reading: reading
          ? {
              liner_diameter: reading.liner_diameter,
              efficiency_percent: reading.efficiency_percent,
              spm: reading.spm ?? null,
            }
          : null,
      };
    }),
  };
}

function replace(state: State, { well_id, versions, rows }: PumpGrid) {
  if (
    state.pumps.length !== Object.keys(versions).length ||
    state.pumps.some((row) => versions[row.id] !== (row.revision ?? row.id))
  ) {
    throw new PumpConflict("Pumps changed. Reload before saving.");
  }
  const previous = indexReadings(state);
  const pumps = rows.map((row, index) => ({
    well_id,
    id: row.id ?? crypto.randomUUID(),
    revision: crypto.randomUUID(),
    sort_order: index + 1,
    model: row.model || null,
    stroke_length: row.stroke_length,
    routed: row.routed ?? null,
  }));
  const pumpReadings = rows.flatMap(({ reading }, index) => {
    if (!reading) return [];
    const pump_id = pumps[index].id;
    return [
      {
        ...reading,
        spm: reading.spm ?? null,
        well_id,
        pump_id,
        id: previous.get(pump_id)?.id ?? crypto.randomUUID(),
      },
    ];
  });
  return { pumps, pumpReadings };
}

export const pumpService = {
  async get(query: PumpQuery) {
    const { well_id, snapshot_id } = query;
    if (snapshot_id) {
      const row = await snapshotRepository.find(snapshot_id, well_id);
      if (!row?.document) throw new PumpNotFound();
      return serialize(query, readSnapshot(row.document, well_id));
    }
    const current = await pumpRepository.find(well_id);
    if (!current) throw new PumpNotFound();
    return serialize(query, current);
  },
  async save(input: PumpGrid) {
    const { well_id, snapshot_id } = input;
    const state = snapshot_id
      ? await editSnapshot(snapshot_id, well_id, (doc) => {
          const next = replace(doc, input);
          doc.pumps = next.pumps;
          doc.pumpReadings = next.pumpReadings;
        })
      : await pumpRepository.save(well_id, (previous) =>
          replace(previous, input),
        );
    if (!state) throw new PumpNotFound();
    return serialize(input, state);
  },
};
