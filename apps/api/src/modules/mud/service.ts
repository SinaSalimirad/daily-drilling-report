import { mudRepository, snapshotRepository } from "@daily-drilling-report/db";
import type {
  MudGrid,
  MudQuery,
  MudResponse,
  SnapshotDocument,
} from "@daily-drilling-report/validations";
import { mudSampleResponseSchema } from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";

export const mudInUseMessage =
  "Disconnect this mud from all pits before deleting it.";
export class MudConflict extends Error {}
export class MudNotFound extends Error {}
type State = Pick<SnapshotDocument, "muds" | "mudProperties">;

function serialize(
  { well_id, snapshot_id }: MudQuery,
  state: State,
): MudResponse {
  const grouped = new Map<string, MudResponse["rows"][number]["samples"]>();
  for (const sample of state.mudProperties) {
    const { mud_id } = sample;
    const samples = grouped.get(mud_id) ?? [];
    samples.push(mudSampleResponseSchema.parse(sample));
    grouped.set(mud_id, samples);
  }
  return {
    well_id,
    snapshot_id,
    versions: Object.fromEntries(
      state.muds.map((row) => [row.id, row.revision ?? row.id]),
    ),
    rows: state.muds.map(({ id, mud_type }) => ({
      id,
      mud_type: mud_type ?? null,
      samples: grouped.get(id) ?? [],
    })),
  };
}

function replace(state: State, { well_id, versions, rows }: MudGrid) {
  if (
    state.muds.length !== Object.keys(versions).length ||
    state.muds.some((row) => versions[row.id] !== (row.revision ?? row.id))
  ) {
    throw new MudConflict("Mud data changed. Reload before saving.");
  }
  const owners = new Map(
    state.mudProperties.map((row) => [row.id, row.mud_id]),
  );
  const muds = rows.map((row, index) => ({
    id: row.id ?? crypto.randomUUID(),
    well_id,
    mud_type: row.mud_type ?? null,
    revision: crypto.randomUUID(),
    sort_order: index + 1,
  }));
  const mudProperties = rows.flatMap((row, index) =>
    row.samples.map((sample, position) => {
      const mud_id = muds[index].id;
      if (sample.id && owners.get(sample.id) !== mud_id)
        throw new MudConflict("Sample does not belong to this mud.");
      return {
        ...sample,
        id: sample.id ?? crypto.randomUUID(),
        mud_id,
        well_id,
        sort_order: position + 1,
      };
    }),
  );
  return { muds, mudProperties };
}

async function loadMudState({
  well_id,
  snapshot_id,
}: MudQuery): Promise<State> {
  if (snapshot_id) {
    const row = await snapshotRepository.find(snapshot_id, well_id);
    if (!row?.document) throw new MudNotFound();
    return readSnapshot(row.document, well_id);
  }
  const state = await mudRepository.find(well_id);
  if (!state) throw new MudNotFound();
  return state;
}

export function selectHydraulicsSample(samples: State["mudProperties"]) {
  const sample = samples.find((row) => row.selected_for_hydraulics);
  if (!sample) return null;
  const { id, mud_id, mud_weight, rpm_600, rpm_300, rpm_100, rpm_3 } = sample;
  return {
    mud_id,
    sample_id: id,
    mudWeight: mud_weight ?? null,
    densityUnit: "pcf" as const,
    rheology: {
      rpm_600: rpm_600 ?? null,
      rpm_300: rpm_300 ?? null,
      rpm_100: rpm_100 ?? null,
      rpm_3: rpm_3 ?? null,
    },
  };
}

export const mudService = {
  async get(query: MudQuery) {
    return serialize(query, await loadMudState(query));
  },
  async hydraulics(query: MudQuery) {
    return selectHydraulicsSample((await loadMudState(query)).mudProperties);
  },
  async save(input: MudGrid) {
    const { well_id, snapshot_id } = input;
    const state = snapshot_id
      ? await editSnapshot(snapshot_id, well_id, (doc) => {
          const next = replace(doc, input);
          const retained = new Set(next.muds.map((row) => row.id));
          for (const reading of doc.pitReadings) {
            if (reading.mud_id && !retained.has(reading.mud_id))
              throw new MudConflict(mudInUseMessage);
          }
          doc.muds = next.muds;
          doc.mudProperties = next.mudProperties;
        })
      : await mudRepository.save(well_id, (previous) =>
          replace(previous, input),
        );
    if (!state) throw new MudNotFound();
    return serialize(input, state);
  },
};
