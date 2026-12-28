import { bitRepository, snapshotRepository } from "@daily-drilling-report/db";
import type {
  BitQuery,
  BitResponse,
  DeleteBit,
  SaveBit,
  SnapshotDocument,
} from "@daily-drilling-report/validations";
import { editSnapshot, readSnapshot } from "../snapshot/service";

export class BitNotFound extends Error {}
export class BitConflict extends Error {}

// Older snapshots predate bit revisions. Their independent bit ID is the first token.
function response(bit: SnapshotDocument["bit"]): BitResponse {
  return { bit: bit ? { ...bit, revision: bit.revision ?? bit.id } : null };
}

export const bitService = {
  async get({ well_id, snapshot_id }: BitQuery): Promise<BitResponse> {
    if (snapshot_id) {
      const row = await snapshotRepository.find(snapshot_id, well_id);
      if (!row?.document) throw new BitNotFound();
      return response(readSnapshot(row.document, well_id).bit);
    }
    const current = await bitRepository.find(well_id);
    if (current === undefined) throw new BitNotFound();
    return response(current);
  },
  async save(input: SaveBit | DeleteBit): Promise<BitResponse> {
    const { well_id, snapshot_id, revision } = input;
    const settings =
      "bit" in input
        ? {
            ...input.bit,
            bit_type: input.bit.bit_type ?? null,
            known_tfa_in2: input.bit.known_tfa_in2 ?? null,
          }
        : null;
    if (snapshot_id) {
      const updated = await editSnapshot(snapshot_id, well_id, (doc) => {
        if ((doc.bit?.revision ?? doc.bit?.id ?? null) !== revision)
          throw new BitConflict();
        doc.bit = settings
          ? {
              ...settings,
              id: doc.bit?.id ?? crypto.randomUUID(),
              revision: crypto.randomUUID(),
              nozzles: settings.nozzles.map((group) => ({
                ...group,
                id: crypto.randomUUID(),
              })),
            }
          : null;
      });
      if (!updated) throw new BitNotFound();
      return response(updated.bit);
    }
    const saved = await bitRepository.save(well_id, revision, settings);
    if (saved === "missing") throw new BitNotFound();
    if (saved === "conflict") throw new BitConflict();
    return response(saved);
  },
};
