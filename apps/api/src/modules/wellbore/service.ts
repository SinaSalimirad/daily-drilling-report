import { wellboreRepository, wellRepository } from "@daily-drilling-report/db";
import type {
  CreateWellboreSchema,
  UpdateWellbore,
  WellboreGrid,
} from "@daily-drilling-report/validations";

export class WellboreNotFound extends Error {}
export class GridConflict extends Error {}

function serialize<T extends { created_at: Date; updated_at: Date }>(row: T) {
  const { created_at, updated_at, ...fields } = row;
  return {
    ...fields,
    created_at: created_at.toISOString(),
    updated_at: updated_at.toISOString(),
  };
}

export function toResponse(
  row: Awaited<ReturnType<typeof wellboreRepository.find>> | undefined,
) {
  if (!row) throw new WellboreNotFound("Wellbore section not found");
  return {
    ...serialize(row.section),
    planned: row.planned ? serialize(row.planned) : null,
  };
}

export const wellboreService = {
  async saveGrid({ well_id, versions, rows }: WellboreGrid) {
    const result = await wellboreRepository.saveGrid(well_id, versions, rows);
    if (result === "missing") throw new WellboreNotFound("Well not found");
    if (result === "conflict") throw new GridConflict();
    return result.map(toResponse);
  },
  async list(wellId: string) {
    if (!(await wellRepository.find(wellId)))
      throw new WellboreNotFound("Well not found");
    return (await wellboreRepository.list(wellId)).map(toResponse);
  },
  async get(id: string) {
    return toResponse(await wellboreRepository.find(id));
  },
  async create(input: CreateWellboreSchema) {
    return toResponse(await wellboreRepository.create(input));
  },
  async update(id: string, input: UpdateWellbore) {
    return toResponse(await wellboreRepository.update(id, input));
  },
  async remove(id: string) {
    if (!(await wellboreRepository.remove(id)))
      throw new WellboreNotFound("Wellbore section not found");
  },
};
