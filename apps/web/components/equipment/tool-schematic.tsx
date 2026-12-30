import type { InsertedPart } from "@daily-drilling-report/calc";
import type { WellboreRecord } from "@daily-drilling-report/validations";
import { type ReactNode, useId } from "react";
import { WellSchematic } from "@/app/wellbore/_components/geometry";
import { toRow } from "@/app/wellbore/_lib/model";
import { Switch } from "@/components/ui/switch";
import { fmt, type Result, toolName } from "@/lib/equipment";
import type { Tool } from "@/types/equipment.type";
import { identify } from "./geometry";
import { toolColors } from "./tool-body";

type Position = Result["assembly"]["positions"][number];

export function ToolSchematic({
  parts,
  tools,
  active,
  choose,
  sections,
  wellbore,
  onWellboreChange,
  view = "assembly",
  controls,
}: {
  parts: Position[] | InsertedPart[];
  tools: Tool[];
  active: string;
  choose: (id: string) => void;
  sections?: WellboreRecord[];
  wellbore: boolean;
  onWellboreChange: (value: boolean) => void;
  view?: "assembly" | "string" | "bha";
  controls?: ReactNode;
}) {
  const hatch = useId();
  const switchId = useId();
  const parents = new Map(tools.map((t) => [t.id, t]));
  const overlay = parts.flatMap((p) => {
    if (
      !p.odIn ||
      p.topFt === null ||
      p.bottomFt === null ||
      p.bottomFt <= p.topFt
    )
      return [];
    const parent = p.assemblyId ? parents.get(p.assemblyId) : undefined;
    const kind = p.assemblyId ? parent?.tool : "drill_pipe";
    if (!kind) return [];
    const name = identify(tools, p.id);
    const group = parent && parent.parts.length > 1 ? parent : null;
    return [
      {
        id: p.id,
        top: p.topFt,
        bottom: p.bottomFt,
        od: p.odIn,
        kind,
        groupId: group?.id ?? p.id,
        label: group ? toolName(kind) : name,
        color: toolColors[kind],
        name: `${name} · ${fmt(p.topFt)}–${fmt(p.bottomFt)} ft · OD ${fmt(p.odIn)} in · ID ${fmt(p.idIn)} in`,
        selected: p.id === active || p.assemblyId === active,
      },
    ];
  });
  const warning = parts.some((p) => p.lengthFt === null)
    ? "Complete missing lengths to position subsequent tools."
    : parts.some((p) => !p.odIn)
      ? "Enter OD to draw each tool."
      : view !== "assembly" && !parts.length && wellbore && sections?.length
        ? "Set bit MD deeper than the surface return to display the string."
        : null;
  return (
    <WellSchematic
      rows={sections?.map(toRow) ?? []}
      showWellbore={wellbore}
      view={view}
      hatch={hatch}
      parts={overlay}
      choosePart={choose}
      controls={
        <div className="flex flex-wrap items-center gap-3">
          {controls}
          <label
            htmlFor={switchId}
            className="flex cursor-pointer items-center gap-2 text-xs font-medium"
          >
            <Switch
              id={switchId}
              className="cursor-pointer"
              aria-label="Wellbore view"
              checked={wellbore}
              onCheckedChange={onWellboreChange}
            />
            Wellbore view
          </label>
        </div>
      }
    >
      {warning && (
        <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
          {warning}
        </p>
      )}
    </WellSchematic>
  );
}
