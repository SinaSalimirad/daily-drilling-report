import { ASSEMBLY_MODE } from "@daily-drilling-report/constants";
import { VOLUME_FACTOR } from "../constants";
import type {
  AssemblyInput,
  Displacement,
  Input,
  InsertedPart,
  Passage,
  ToolDimensions,
  Value,
} from "../types";
import { finite, magnitude, ordered, sum } from "./shared";
import { feet, inches } from "./units";

/** Convert cylindrical capacity (bbl/ft) to displacement (bbl) over the given part length. */
export function displacement(
  lengthFt: Input,
  odIn: Input,
  idIn: Input,
): Displacement {
  const diagnostics: string[] = [];
  const length = magnitude(lengthFt, "length", diagnostics, true);
  const od = magnitude(odIn, "od", diagnostics, true);
  let id = magnitude(idIn, "id", diagnostics);
  if (od !== null && id !== null && id >= od) {
    diagnostics.push("invalid:id_od");
    id = null;
  }
  if (id === 0) diagnostics.push("blocked:passage");
  // OD defines the closed envelope even when ID is unknown. A zero ID describes a solid part.
  const closedBblFt = od === null ? null : finite(od ** 2 / VOLUME_FACTOR);
  const internalBblFt = id === null ? null : finite(id ** 2 / VOLUME_FACTOR);
  // Factor OD² − ID² to preserve precision for thin walls. The difference represents steel.
  const steelBblFt =
    id === null || od === null
      ? null
      : finite(((od - id) * (od + id)) / VOLUME_FACTOR);
  const volume = (c: Value) =>
    c === null || length === null ? null : finite(c * length);
  return {
    lengthFt: length,
    odIn: od,
    idIn: id,
    closedBblFt,
    internalBblFt,
    steelBblFt,
    closedBbl: volume(closedBblFt),
    internalBbl: volume(internalBblFt),
    steelBbl: volume(steelBblFt),
    diagnostics,
  };
}

function totals(parts: Displacement[], complete = true) {
  const total = (key: "lengthFt" | "closedBbl" | "internalBbl" | "steelBbl") =>
    complete ? sum(parts.map((p) => p[key])) : null;
  return {
    lengthFt: total("lengthFt"),
    closedBbl: total("closedBbl"),
    internalBbl: total("internalBbl"),
    steelBbl: total("steelBbl"),
  };
}

/** Position the configured assembly from the bit upward, then clip each part to the return path. */
export function calculateAssembly(input: AssemblyInput) {
  const diagnostics: string[] = [];
  const bit = magnitude(input.bitFt, "bit", diagnostics);
  const start = magnitude(input.returnFt, "return", diagnostics);
  const dimensions = (part: ToolDimensions, length: Input) =>
    displacement(
      length,
      inches(part.outer_diameter, input.diameterUnit),
      inches(part.inner_diameter, input.diameterUnit),
    );
  const tools = ordered(input.assemblies ?? []).map((parent) => {
    // Detailed sections replace the parent geometry so each physical length contributes once.
    const children =
      parent.mode === ASSEMBLY_MODE.SIMPLE
        ? [parent]
        : ordered(
            (input.assemblySections ?? []).filter(
              (s) => s.assembly_id === parent.id,
            ),
          );
    if (!children.length) diagnostics.push(`missing:sections:${parent.id}`);
    const parts = children.map((part) => {
      const metrics = dimensions(part, feet(part.length, input.lengthUnit));
      diagnostics.push(...metrics.diagnostics.map((d) => `${part.id}:${d}`));
      return {
        id: part.id,
        assemblyId: parent.id,
        tool: parent.tool,
        ...metrics,
      };
    });
    return { id: parent.id, parts, ...totals(parts, parts.length > 0) };
  });
  if (!input.assemblies) diagnostics.push("missing:assembly");
  const parts = tools.flatMap((t) => t.parts);
  const configured = totals(
    parts,
    !!input.assemblies && tools.every((t) => t.parts.length > 0),
  );

  // Use one cumulative length from the bit so adjacent segments share endpoints.
  let below: Value = 0;
  const positions =
    configured.lengthFt === null
      ? []
      : parts
          .slice()
          .reverse()
          .map((part) => {
            const bottomFt: Value =
              bit === null || below === null ? null : bit - below;
            below =
              below === null || part.lengthFt === null
                ? null
                : below + part.lengthFt;
            const topFt: Value =
              bit === null || below === null ? null : bit - below;
            return { ...part, topFt, bottomFt };
          })
          .reverse();
  const topFt =
    configured.lengthFt === null
      ? null
      : positions.length
        ? positions[0].topFt
        : bit;
  const insertedParts: InsertedPart[] = [];
  // Pipe above the assembly starts at MD zero. Only its length below the return datum is inserted.
  const uniformFullFt = topFt === null ? null : Math.max(0, topFt);
  const valid =
    bit !== null && start !== null && bit >= start && topFt !== null;
  if (bit !== null && start !== null && bit < start)
    diagnostics.push("invalid:depth_order");
  const uniformInsertedFt = valid ? Math.max(0, topFt - start) : null;
  if (valid) {
    if (topFt > start) {
      const pipe = input.uniformPipe;
      if (!pipe) diagnostics.push("missing:uniform_pipe");
      const metrics = dimensions(
        pipe ?? { inner_diameter: null, outer_diameter: null },
        topFt - start,
      );
      diagnostics.push(...metrics.diagnostics.map((d) => `uniform:${d}`));
      insertedParts.push({
        id: "uniform",
        assemblyId: null,
        topFt: start,
        bottomFt: topFt,
        ...metrics,
      });
    }
    for (const p of positions) {
      if (p.bottomFt === null || p.topFt === null || p.bottomFt <= start)
        continue;
      // A partially inserted part contributes only the overlap with [return MD, bit MD].
      const top = Math.max(start, p.topFt);
      insertedParts.push({
        id: p.id,
        assemblyId: p.assemblyId,
        topFt: top,
        bottomFt: p.bottomFt,
        ...displacement(p.bottomFt - top, p.odIn, p.idIn),
      });
    }
  }
  const passage: Passage = !valid
    ? "unknown"
    : insertedParts.some((p) => p.idIn === 0)
      ? "blocked"
      : insertedParts.some((p) => p.idIn === null || p.odIn === null)
        ? "unknown"
        : "open";
  return {
    tools,
    configured,
    positions,
    topFt,
    uniformFullFt,
    uniformInsertedFt,
    partiallyInserted: valid ? topFt < start : null,
    inserted: valid
      ? { parts: insertedParts, passage, ...totals(insertedParts) }
      : null,
    diagnostics,
  };
}
