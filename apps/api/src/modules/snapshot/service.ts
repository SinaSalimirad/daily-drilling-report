import { snapshotRepository } from "@daily-drilling-report/db";
import {
  type SnapshotDocument,
  snapshotDocumentSchema,
} from "@daily-drilling-report/validations";
export function readSnapshot(document: unknown, wellId: string) {
  const parsed = snapshotDocumentSchema.parse(document);
  if (parsed.well.id !== wellId) throw Error("Invalid report owner");
  return parsed;
}
export async function editSnapshot(
  id: string,
  wellId: string,
  change: (doc: SnapshotDocument) => void,
) {
  return snapshotRepository.edit(id, wellId, (value) => {
    const doc = readSnapshot(value, wellId);
    change(doc);
    return snapshotDocumentSchema.parse(doc);
  });
}
