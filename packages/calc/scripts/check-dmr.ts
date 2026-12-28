import { resolve } from "node:path";
import reports from "../tests/fixtures/dmr.json";

function children(node: Bun.XML.Node, name: string) {
  return node.children.filter(
    (child): child is Bun.XML.Node =>
      typeof child !== "string" && "name" in child && child.name === name,
  );
}

// Read only cached cell values. Never execute workbook macros or formulas.
async function readDMR(path: string) {
  const files = await new Bun.Archive(
    await Bun.file(path).arrayBuffer(),
  ).files();
  async function xml(name: string) {
    const file = files.get(name);
    if (!file) throw new Error(`Missing ${name} in ${path}`);
    return Bun.XML.parse(await file.text(), { compact: false });
  }

  const workbook = await xml("xl/workbook.xml");
  const [sheets] = children(workbook, "sheets");
  const sheet = children(sheets, "sheet").find(
    (row) => row.attributes.name === "DMR",
  );
  const relations = await xml("xl/_rels/workbook.xml.rels");
  const target = children(relations, "Relationship").find(
    (row) => row.attributes.Id === sheet?.attributes["r:id"],
  )?.attributes.Target;
  if (!target) throw new Error(`Missing DMR sheet in ${path}`);

  const worksheet = await xml(
    target.startsWith("/") ? target.slice(1) : `xl/${target}`,
  );
  const [data] = children(worksheet, "sheetData");
  const cells = new Map<string, string | number>();
  for (const row of children(data, "row")) {
    for (const cell of children(row, "c")) {
      const value = children(cell, "v")[0]?.children[0];
      if (typeof value !== "string") continue;
      cells.set(
        cell.attributes.r,
        cell.attributes.t === "e" ? value : Number(value),
      );
    }
  }
  return cells;
}

const directory = resolve(import.meta.dir, "../../../idea");
for (const { report, ...expected } of reports) {
  const pattern = new Bun.Glob(`DMR-SAVA-${report},*.xlsm`);
  const paths = [...pattern.scanSync({ cwd: directory, absolute: true })];
  if (paths.length !== 1)
    throw new Error(`Expected one DMR ${report} workbook in ${directory}`);
  const cells = await readDMR(paths[0]);
  for (const [address, value] of Object.entries(expected)) {
    const actual = cells.get(address) ?? null;
    if (actual !== value)
      throw new Error(
        `DMR ${report} ${address} expected ${value}, received ${actual}`,
      );
  }
  console.log(`DMR ${report} verified ${Object.keys(expected).length} cells`);
}
