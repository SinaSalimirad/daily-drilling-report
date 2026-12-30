import type { WellboreRecord } from "@daily-drilling-report/validations";
import { Eye } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { sectionColors } from "@/app/wellbore/_lib/geometry";
import { label } from "@/app/wellbore/_lib/grid";
import { card, heading } from "@/components/equipment/geometry";
import { ToolSchematic } from "@/components/equipment/tool-schematic";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fmt, type Result } from "@/lib/equipment";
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
  parts: all,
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
  const [wellbore, setWellbore] = useState(false);
  const [bhaOnly, setBhaOnly] = useState(false);
  const bha = all.filter((p) => p.tool !== "drill_pipe");
  const canFocus = bha.length > 0 && bha.length < all.length;
  const focus = canFocus && bhaOnly;
  const parts = focus ? bha : all;
  const selected = (p: Position) => p.id === active || p.assemblyId === active;
  const layers = (sections ?? []).map((section) => ({
    section,
    match: parts.some((p) => selected(p) && overlaps(p, section)),
  }));
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            title="String schematic"
            aria-label="String schematic"
          />
        }
      >
        <Eye />
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle className="sr-only">String schematic</DialogTitle>
        <div className="grid min-w-0 items-start gap-4">
          <ToolSchematic
            view={focus ? "bha" : "string"}
            controls={
              canFocus && (
                <Button
                  size="xs"
                  variant="outline"
                  aria-pressed={focus}
                  onClick={() => setBhaOnly(!focus)}
                >
                  {focus ? "Full string" : "BHA only"}
                </Button>
              )
            }
            parts={parts}
            tools={tools}
            active={active}
            choose={choose}
            sections={sections}
            wellbore={wellbore}
            onWellboreChange={setWellbore}
          />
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
                            ? "Highlighted sections overlap the selection in the preview."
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
