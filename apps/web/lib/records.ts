import {
  type BitQuery,
  bitResponseSchema,
  type DeleteBit,
  type MudGrid,
  mudResponseSchema,
  type PitGrid,
  type PumpGrid,
  pitResponseSchema,
  pumpResponseSchema,
  type SaveBit,
} from "@daily-drilling-report/validations";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";

export type Scope = BitQuery;
export function scopeKey(scope: Scope) {
  return [scope.well_id, scope.snapshot_id ?? "current"];
}

export class RecordConflict extends Error {}
export function unwrap<T>({
  data,
  error,
  status,
}: {
  data: T | null;
  error: { value: unknown } | null;
  status: number;
}) {
  if (error) {
    const value = error.value;
    const message =
      value &&
      typeof value === "object" &&
      "message" in value &&
      typeof value.message === "string"
        ? value.message
        : "Could not complete the request.";
    if (status === 409) throw new RecordConflict(message);
    throw new Error(message);
  }
  if (data == null) throw new Error("No response from server.");
  return data;
}

function source<T, Payload>(
  key: string,
  read: (query: Scope, signal: AbortSignal) => Promise<T>,
  save: (payload: Payload) => Promise<T>,
) {
  return {
    key,
    save,
    query: (scope: Scope) =>
      queryOptions({
        queryKey: [key, ...scopeKey(scope)],
        retry: 1,
        queryFn: ({ signal }) => read(scope, signal),
      }),
  };
}
export const pumps = source(
  "pumps",
  async (query, signal) =>
    pumpResponseSchema.parse(
      unwrap(await api.pumps.get({ query, fetch: { signal } })),
    ),
  async (payload: PumpGrid) =>
    pumpResponseSchema.parse(unwrap(await api.pumps.put(payload))),
);
export const pits = source(
  "pits",
  async (query, signal) =>
    pitResponseSchema.parse(
      unwrap(await api.pits.get({ query, fetch: { signal } })),
    ),
  async (payload: PitGrid) =>
    pitResponseSchema.parse(unwrap(await api.pits.put(payload))),
);
export const muds = source(
  "muds",
  async (query, signal) =>
    mudResponseSchema.parse(
      unwrap(await api.muds.get({ query, fetch: { signal } })),
    ),
  async (payload: MudGrid) =>
    mudResponseSchema.parse(unwrap(await api.muds.put(payload))),
);
export const bits = source(
  "bits",
  async (query, signal) =>
    bitResponseSchema.parse(
      unwrap(await api.bits.get({ query, fetch: { signal } })),
    ),
  async (payload: SaveBit | DeleteBit) =>
    bitResponseSchema.parse(
      unwrap(
        "bit" in payload
          ? await api.bits.put(payload)
          : await api.bits.delete(null, { query: payload }),
      ),
    ),
);

export function resultsQuery(query: Scope) {
  return queryOptions({
    queryKey: ["well-results", ...scopeKey(query)],
    retry: 1,
    queryFn: async ({ signal }) =>
      unwrap(await api.hydraulics.report.get({ query, fetch: { signal } })),
  });
}
