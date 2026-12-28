import { pitRepository, snapshotRepository } from "@daily-drilling-report/db";
import type {
  PitGrid,
  PitQuery,
  PitResponse,
  SnapshotDocument,
} from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";

export class PitNotFound extends Error {}
export class PitConflict extends Error {}
type State = Pick<SnapshotDocument, "pits" | "pitReadings">;

function indexReadings(state: State) {
  const readings = new Map(state.pitReadings.map((row) => [row.pit_id, row]));
  if (readings.size !== state.pitReadings.length)
    throw new PitConflict("Multiple readings exist for the same pit.");
  return readings;
}

function serialize(
  { well_id, snapshot_id }: PitQuery,
  state: State,
): PitResponse {
  const readings = indexReadings(state);
  return {
    well_id,
    snapshot_id,
    versions: Object.fromEntries(
      state.pits.map((row) => [row.id, row.revision ?? row.id]),
    ),
    rows: state.pits.map(({ id, name, capacity }) => {
      const reading = readings.get(id);
      return {
        id,
        name,
        capacity: capacity ?? null,
        reading: reading
          ? {
              volume: reading.volume ?? null,
              mud_weight: reading.mud_weight ?? null,
              mud_id: reading.mud_id ?? null,
              status: reading.status,
              is_onloop: reading.is_onloop,
            }
          : null,
      };
    }),
  };
}

function replace(
  state: State,
  muds: { id: string }[],
  { well_id, versions, rows }: PitGrid,
) {
  if (
    state.pits.length !== Object.keys(versions).length ||
    state.pits.some((row) => versions[row.id] !== (row.revision ?? row.id))
  ) {
    throw new PitConflict("Pits changed. Reload before saving.");
  }
  const previous = indexReadings(state);
  const available = new Set(muds.map((row) => row.id));
  const pits = rows.map((row, index) => ({
    well_id,
    id: row.id ?? crypto.randomUUID(),
    revision: crypto.randomUUID(),
    sort_order: index + 1,
    name: row.name,
    capacity: row.capacity ?? null,
  }));
  const pitReadings = rows.flatMap(({ reading }, index) => {
    if (!reading) return [];
    if (reading.mud_id && !available.has(reading.mud_id))
      throw new PitConflict(
        "The selected mud is unavailable in this well or report.",
      );
    const pit_id = pits[index].id;
    return [
      {
        ...reading,
        volume: reading.volume ?? null,
        mud_weight: reading.mud_weight ?? null,
        mud_id: reading.mud_id ?? null,
        well_id,
        pit_id,
        id: previous.get(pit_id)?.id ?? crypto.randomUUID(),
      },
    ];
  });
  return { pits, pitReadings };
}

export const pitService = {
  async get(query: PitQuery) {
    const { well_id, snapshot_id } = query;
    if (snapshot_id) {
      const row = await snapshotRepository.find(snapshot_id, well_id);
      if (!row?.document) throw new PitNotFound();
      return serialize(query, readSnapshot(row.document, well_id));
    }
    const current = await pitRepository.find(well_id);
    if (!current) throw new PitNotFound();
    return serialize(query, current);
  },
  async save(input: PitGrid) {
    const { well_id, snapshot_id } = input;
    const state = snapshot_id
      ? await editSnapshot(snapshot_id, well_id, (doc) => {
          const next = replace(doc, doc.muds, input);
          doc.pits = next.pits;
          doc.pitReadings = next.pitReadings;
        })
      : await pitRepository.save(well_id, (previous, muds) =>
          replace(previous, muds, input),
        );
    if (!state) throw new PitNotFound();
    return serialize(input, state);
  },
};
