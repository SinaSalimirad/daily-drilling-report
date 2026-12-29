import { card } from "@/components/equipment/geometry";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { display, type Mode, type Report, readings } from "../_lib/preview";
import { Intervals } from "./intervals";

const views = [
  ["annulus", "Annulus"],
  ["string", "Drill string"],
  ["cleaning", "Hole cleaning"],
  ["bit", "Bit & nozzles"],
  ["rheology", "Rheology"],
  ["circulation", "Circulation"],
] as const;

function Values({
  rows,
}: {
  rows: [string, number | null | undefined, string?, number?][];
}) {
  return (
    <dl className="grid grid-cols-2 gap-px border-t bg-border sm:grid-cols-4">
      {rows.map(([label, value, unit, digits]) => (
        <div key={label} className="bg-background p-4">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">
            {display(value, digits)}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {unit}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Details({ report, mode }: { report: Report; mode: Mode }) {
  const { bit, rheology, circulation } = report;
  return (
    <Tabs defaultValue="annulus" className={cn(card, "gap-0")}>
      <div className="overflow-x-auto px-2">
        <TabsList
          aria-label="Hydraulics details"
          variant="line"
          className="group-data-horizontal/tabs:h-12"
        >
          {views.map(([key, name]) => (
            <TabsTrigger
              key={key}
              value={key}
              className="px-3 after:bg-emerald-700 data-active:text-emerald-800"
            >
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {(["annulus", "string", "cleaning"] as const).map((view) => (
        <TabsContent key={view} value={view}>
          <Intervals view={view} report={report} mode={mode} />
        </TabsContent>
      ))}
      <TabsContent value="bit">
        <Values
          rows={[
            ["Total flow area", bit?.tfaIn2, "in²", 4],
            ["Discharge coefficient", bit?.dischargeCoefficient],
            ["Bit pressure loss", bit?.pressureLossPsi, "psi"],
            ["Jet velocity", bit?.jetVelocityFtSec, "ft/s"],
            ["Bit hydraulic power", bit?.bitHhp, "hp"],
            ["Hydraulic power per area", bit?.hsi, "hp/in²"],
            ["Impact force", bit?.impactForceLbf, "lbf"],
            ["Impact force per area", bit?.impactForcePerIn2, "lbf/in²"],
          ]}
        />
      </TabsContent>
      <TabsContent value="rheology">
        <Values
          rows={[
            ["600 rpm", readings.rpm_600],
            ["300 rpm", readings.rpm_300],
            ["100 rpm", readings.rpm_100],
            ["3 rpm", readings.rpm_3],
            ["Pipe flow index (np)", rheology?.np, "", 4],
            ["Pipe consistency (Kp)", rheology?.kp, "", 4],
            ["Annular flow index (na)", rheology?.na, "", 4],
            ["Annular consistency (Ka)", rheology?.ka, "", 4],
          ]}
        />
      </TabsContent>
      <TabsContent value="circulation">
        <Values
          rows={[
            [
              "Drill string volume",
              report.assembly.inserted?.internalBbl,
              "bbl",
            ],
            ["Annular volume", report.annularBbl, "bbl"],
            ["In-hole volume", circulation.inHoleBbl, "bbl"],
            ["Total circulating volume", circulation.tctBbl, "bbl"],
            ["Surface to bit", circulation.down.minutes, "min"],
            ["Bottoms up", circulation.bottomsUp.minutes, "min"],
            ["Surface turnover", circulation.turnover.minutes, "min"],
            ["Total circulation time", circulation.tct.minutes, "min"],
          ]}
        />
      </TabsContent>
    </Tabs>
  );
}
