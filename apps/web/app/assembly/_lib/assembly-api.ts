import {
  type AssemblyGrid,
  type AssemblyQuery,
  assemblyGridSchema,
} from "@daily-drilling-report/validations";
import { numeric } from "@/app/wellbore/_lib/model";
import { api } from "@/lib/api";
import { blank } from "@/lib/equipment";
import type { Equipment, Part, Tool } from "@/types/equipment.type";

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
export function fromGrid(grid: AssemblyGrid, legacyId = "uniform"): Equipment {
  const { specs, od, bore, ...depths } = grid.operating ?? {
    ...blank.operating,
    specs: undefined,
    od: "",
    bore: "",
  };
  const tools: Tool[] = grid.rows.map((row) =>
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
  // Materialize the legacy surface pipe once. Its temporary ID must stay
  // stable across renders so the editor can compare drafts with the baseline.
  if (od) {
    const fixed = grid.rows.reduce(
      (sum, row) =>
        sum +
        (row.mode === "simple"
          ? row.length
          : row.sections.reduce((total, part) => total + part.length, 0)),
      0,
    );
    const length = Number((Number(depths.bit) - fixed).toFixed(4));
    tools.unshift({
      id: "uniform",
      name: "",
      length: length > 0 ? String(length) : "",
      od,
      bore,
      tool: "drill_pipe",
      parts: [],
    });
  }
  return {
    assembly: tools.map((t) => ({
      ...t,
      ...specs?.[t.id],
      id: t.id === "uniform" ? legacyId : t.id,
    })),
    operating: depths,
  };
}

export const assemblyKey = ({ well_id }: AssemblyQuery) => [
  "assemblies",
  well_id,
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
export function assemblyPayload({
  well_id,
  equipment,
  revision,
}: AssemblyQuery & {
  revision: string | null;
  equipment: Equipment;
  snapshotId?: string;
}) {
  const tools = equipment.assembly.map((t) =>
    t.id === "uniform" ? { ...t, id: crypto.randomUUID() } : t,
  );
  const specs = Object.fromEntries(
    tools
      .filter((t) => t.weight || t.grade)
      .map((t) => [t.id, { weight: t.weight ?? "", grade: t.grade ?? "" }]),
  );
  const operating = {
    ...equipment.operating,
    od: "",
    bore: "",
    ...(Object.keys(specs).length ? { specs } : {}),
  };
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
  return assemblyGridSchema.parse({ well_id, operating, revision, rows });
}
export async function saveAssembly(
  input: Parameters<typeof assemblyPayload>[0],
) {
  const { snapshotId } = input;
  const payload = assemblyPayload(input);
  const { data, error, status } = await (snapshotId
    ? api.snapshots({ id: snapshotId }).assembly.put(payload)
    : api.assemblies.put(payload));
  if (status === 409)
    throw new SaveConflict(
      "Assembly changed. Discard your draft to load the latest version.",
    );
  if (error) throw Error("Could not save assembly. Please retry.");
  return assemblyGridSchema.parse(data);
}
