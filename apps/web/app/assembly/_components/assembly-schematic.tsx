import type { WellboreRecord } from "@daily-drilling-report/validations";
import Link from "next/link";
import { useId, useState } from "react";
import { WellSchematic } from "@/app/wellbore/_components/geometry";
import { sectionColors } from "@/app/wellbore/_lib/geometry";
import { label } from "@/app/wellbore/_lib/grid";
import { toRow } from "@/app/wellbore/_lib/model";
import { card, heading, identify } from "@/components/equipment/geometry";
import { toolColors } from "@/components/equipment/tool-body";
import { Switch } from "@/components/ui/switch";
import { fmt, type Result, toolName } from "@/lib/equipment";
import type { Tool } from "@/types/equipment.type";

type Assembly = Result["assembly"];
type Position = Assembly["positions"][number];

function overlaps(part: Position, section: WellboreRecord) {
  const { topFt, bottomFt } = part;
  const { top_md, bottom_md } = section;
  return (
    topFt !== null &&
    bottomFt !== null &&
    top_md !== null &&
    bottom_md !== null &&
    Math.min(bottomFt, bottom_md) > Math.max(topFt, top_md)
  );
}

export function AssemblySchematic({
  parts,
  tools,
  active,
  choose,
  sections,
  failed,
}: {
  parts: Position[];
  tools: Tool[];
  active: string;
  choose: (id: string) => void;
  sections?: WellboreRecord[];
  failed: boolean;
}) {
  const hatch = useId();
  const [wellbore, setWellbore] = useState(false);
  const switchId = useId();
  const selected = (p: Position) => p.id === active || p.assemblyId === active;
  const groups = new Map(
    tools.filter((t) => t.parts.length > 1).map((t) => [t.id, t]),
  );
  const overlay = parts.flatMap((p) => {
    if (!p.odIn || p.topFt === null || p.bottomFt === null) return [];
    const name = identify(tools, p.id);
    return [
      {
        id: p.id,
        top: p.topFt,
        bottom: p.bottomFt,
        od: p.odIn,
        kind: p.tool,
        groupId: groups.has(p.assemblyId) ? p.assemblyId : p.id,
        label: groups.has(p.assemblyId) ? toolName(p.tool) : name,
        color: toolColors[p.tool],
        name: `${name} · ${fmt(p.topFt)}–${fmt(p.bottomFt)} ft · OD ${fmt(p.odIn)} in · ID ${fmt(p.idIn)} in`,
        selected: selected(p),
      },
    ];
  });
  const warning = parts.some((p) => p.lengthFt === null)
    ? "Complete missing lengths to position subsequent tools."
    : parts.some((p) => !p.odIn)
      ? "Enter OD to draw each tool."
      : null;
  const layers = (sections ?? []).map((section) => ({
    section,
    match: parts.some((p) => selected(p) && overlaps(p, section)),
  }));
  return (
    <aside className="grid min-w-0 items-start gap-4">
      <WellSchematic
        rows={sections?.map(toRow) ?? []}
        showWellbore={wellbore}
        hatch={hatch}
        parts={overlay}
        choosePart={choose}
        controls={
          <label
            htmlFor={switchId}
            className="flex cursor-pointer items-center gap-2 text-xs font-medium"
          >
            <Switch
              id={switchId}
              className="cursor-pointer"
              aria-label="Wellbore view"
              checked={wellbore}
              onCheckedChange={setWellbore}
            />
            Wellbore view
          </label>
        }
      >
        {warning && (
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            {warning}
          </p>
        )}
      </WellSchematic>
      {wellbore && (
        <section className={card}>
          <header className={heading}>
            <h2 className="font-semibold">Wellbore sections</h2>
            <Link
              className="text-xs text-emerald-800 hover:underline"
              href="/wellbore"
            >
              Wellbore ↗
            </Link>
          </header>
          <p className="border-t px-4 py-3 text-xs text-muted-foreground">
            {failed
              ? "Could not load wellbore sections."
              : !sections
                ? "Loading sections…"
                : !sections.length
                  ? "Save sections in Wellbore to see them here."
                  : !parts.length
                    ? "Saved sections · MD (ft)"
                    : parts.some((p) => selected(p) && p.bottomFt === null)
                      ? "Complete missing lengths to position the selected tool."
                      : layers.some((layer) => layer.match)
                        ? "Highlighted sections overlap the selection in the surface preview."
                        : "No section matches the selected depth interval."}
          </p>
          <ul className="divide-y">
            {layers.map(({ section, match }) => {
              const color = sectionColors[section.section_type];
              return (
                <li
                  key={section.id}
                  className="flex flex-wrap items-center justify-between gap-1 px-4 py-3 text-xs"
                  style={
                    match
                      ? {
                          backgroundColor: `${color}0d`,
                          boxShadow: `inset 3px 0 ${color}`,
                        }
                      : undefined
                  }
                >
                  <span className="font-semibold" style={{ color }}>
                    {label(section.section_type)}
                  </span>
                  <span className="tabular-nums">
                    {fmt(section.top_md)}–{fmt(section.bottom_md)} ft
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </aside>
  );
}
