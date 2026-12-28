import {
  hydraulicsRepository,
  snapshotRepository,
} from "@daily-drilling-report/db";
import type {
  DeleteHydraulics,
  HydraulicsQuery,
  SaveHydraulics,
} from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";

export class HydraulicsNotFound extends Error {}
export class HydraulicsConflict extends Error {}

export const hydraulicsService = {
  async get({ well_id, snapshot_id }: HydraulicsQuery) {
    if (snapshot_id) {
      const row = await snapshotRepository.find(snapshot_id, well_id);
      if (!row?.document) throw new HydraulicsNotFound();
      return { hydraulics: readSnapshot(row.document, well_id).hydraulics };
    }
    const hydraulics = await hydraulicsRepository.find(well_id);
    if (hydraulics === undefined) throw new HydraulicsNotFound();
    return { hydraulics };
  },
  async save(input: SaveHydraulics | DeleteHydraulics) {
    const { well_id, snapshot_id, revision } = input;
    const settings = "settings" in input ? input.settings : null;
    if (snapshot_id) {
      const result = await editSnapshot(snapshot_id, well_id, (doc) => {
        if ((doc.hydraulics?.revision ?? null) !== revision)
          throw new HydraulicsConflict();
        doc.hydraulics = settings
          ? { revision: crypto.randomUUID(), settings }
          : null;
      });
      if (!result) throw new HydraulicsNotFound();
      return { hydraulics: result.hydraulics };
    }
    const hydraulics = await hydraulicsRepository.save(
      well_id,
      revision,
      settings,
    );
    if (hydraulics === "missing") throw new HydraulicsNotFound();
    if (hydraulics === "conflict") throw new HydraulicsConflict();
    return { hydraulics };
  },
};
