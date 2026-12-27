import {
  type AssemblyGrid,
  type AssemblyQuery,
  assemblyGridSchema,
} from "@daily-drilling-report/validations";
import { numeric } from "@/app/wellbore/_lib/model";
import { api } from "@/lib/api";
import type { Part, Tool } from "@/types/equipment.type";

function dimensions(row: Part) {
  return {
    length: numeric(row.length),
    outer_diameter: numeric(row.od),
    inner_diameter: numeric(row.bore),
  };
}
function toPart(row: {
  id: string;
  length: number;
  outer_diameter: number;
  inner_diameter: number | null;
  name?: string;
}): Part {
  return {
    id: row.id,
    name: row.name ?? "",
    length: String(row.length),
    od: String(row.outer_diameter),
    bore: String(row.inner_diameter ?? ""),
  };
}
export function toTools(grid: AssemblyGrid): Tool[] {
  return grid.rows.map((row) =>
    row.mode === "simple"
      ? { ...toPart(row), tool: row.tool, parts: [] }
      : {
          id: row.id,
          name: "",
          length: "",
          od: "",
          bore: "",
          tool: row.tool,
          parts: row.sections.map(toPart),
        },
  );
}

export const assemblyKey = ({ well_id, date }: AssemblyQuery) => [
  "assemblies",
  well_id,
  date,
];
export async function fetchAssembly(scope: AssemblyQuery, signal: AbortSignal) {
  const { data, error } = await api.assemblies.get({
    query: scope,
    fetch: { signal },
  });
  if (error) throw Error("Could not load assembly.");
  return assemblyGridSchema.parse(data);
}
export class SaveConflict extends Error {}
export async function saveAssembly({
  well_id,
  date,
  revision,
  tools,
}: AssemblyQuery & { revision: string | null; tools: Tool[] }) {
  const rows = tools.map((row) => {
    const base = { id: row.id, tool: row.tool };
    return row.parts.length
      ? {
          ...base,
          mode: "detailed",
          sections: row.parts.map((part) => ({
            id: part.id,
            name: part.name,
            ...dimensions(part),
          })),
        }
      : { ...base, mode: "simple", ...dimensions(row) };
  });
  const payload = assemblyGridSchema.parse({ well_id, date, revision, rows });
  const { data, error, status } = await api.assemblies.put(payload);
  if (status === 409)
    throw new SaveConflict(
      "Assembly changed. Discard your draft to load the latest version.",
    );
  if (error) throw Error("Could not save assembly. Please retry.");
  return assemblyGridSchema.parse(data);
}
