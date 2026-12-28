import { assemblyRepository } from "@daily-drilling-report/db";
import {
  type AssemblyGrid,
  type AssemblyQuery,
  operatingSchema,
} from "@daily-drilling-report/validations";

export class AssemblyConflict extends Error {}
export class AssemblyWellNotFound extends Error {}

type Row = AssemblyGrid["rows"][number];
export function serializeAssembly(
  scope: AssemblyQuery,
  data: Awaited<ReturnType<typeof assemblyRepository.list>>,
): AssemblyGrid {
  if (!data.length) throw new AssemblyWellNotFound();
  const rows: Row[] = [];
  for (const { tool, section } of data) {
    if (!tool) continue;
    const {
      id,
      tool: kind,
      mode,
      length,
      outer_diameter,
      inner_diameter,
    } = tool;
    if (mode === "simple") {
      if (length === null || outer_diameter === null)
        throw Error("Incomplete tool geometry");
      rows.push({
        id,
        tool: kind,
        mode,
        length,
        outer_diameter,
        inner_diameter,
      });
    } else {
      if (!section || section.outer_diameter === null)
        throw Error("Incomplete component geometry");
      let row = rows.at(-1);
      if (row?.id !== id || row.mode !== "detailed") {
        row = { id, tool: kind, mode, sections: [] };
        rows.push(row);
      }
      row.sections.push({
        id: section.id,
        name: section.name,
        length: section.length,
        outer_diameter: section.outer_diameter,
        inner_diameter: section.inner_diameter,
      });
    }
  }
  return {
    ...scope,
    revision: data[0].revision,
    operating: operatingSchema.nullable().parse(data[0].operating),
    rows,
  };
}
export const assemblyService = {
  async get(scope: AssemblyQuery) {
    return serializeAssembly(scope, await assemblyRepository.list(scope));
  },
  async save({
    rows,
    revision,
    operating,
    ...scope
  }: AssemblyGrid): Promise<AssemblyGrid> {
    const tools = rows.map((row, index) => {
      const sort_order = index + 1;
      return row.mode === "simple"
        ? { ...row, sort_order }
        : { id: row.id, tool: row.tool, mode: row.mode, sort_order };
    });
    const sections = rows.flatMap((row) =>
      row.mode === "simple"
        ? []
        : row.sections.map((part, index) => ({
            ...part,
            assembly_id: row.id,
            sort_order: index + 1,
          })),
    );
    const result = await assemblyRepository.save(
      scope,
      revision,
      tools,
      sections,
      operating,
    );
    if (result === "missing") throw new AssemblyWellNotFound();
    if (result === "conflict") throw new AssemblyConflict();
    return { ...scope, operating, rows, revision: result.revision };
  },
};
