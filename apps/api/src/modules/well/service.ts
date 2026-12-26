import { wellRepository } from "@daily-drilling-report/db";
import type { well } from "@daily-drilling-report/db/schema";
import type {
  CreateWell,
  UpdateWell,
} from "@daily-drilling-report/validations";
import type { WellResponse } from "./model";

export class WellNotFound extends Error {}
export class WellInUse extends Error {}

function toResponse(row: typeof well.$inferSelect): WellResponse {
  return {
    id: row.id,
    name: row.name,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export const wellService = {
  async list() {
    return (await wellRepository.list()).map(toResponse);
  },

  async get(id: string) {
    const row = await wellRepository.find(id);
    if (!row) throw new WellNotFound();
    return toResponse(row);
  },

  async create({ name }: CreateWell) {
    return toResponse(await wellRepository.create(name));
  },

  async update(id: string, { name }: UpdateWell) {
    const row = await wellRepository.rename(id, name);
    if (!row) throw new WellNotFound();
    return toResponse(row);
  },

  async remove(id: string) {
    const result = await wellRepository.remove(id);
    if (result === "missing") throw new WellNotFound();
    if (result === "in_use") throw new WellInUse();
  },
};
