"use client";

import { CircleAlert, Droplets, Gauge, Timer, Waves } from "lucide-react";
import { useMemo, useState } from "react";
import { card } from "@/components/equipment/geometry";
import { Button } from "@/components/ui/button";
import { Density } from "./_components/density";
import { Details } from "./_components/details";
import { EditInputs } from "./_components/inputs";
import { Pressure } from "./_components/pressure";
import { bit, defaults, display, type Mode, preview } from "./_lib/preview";

export default function HydraulicsPage() {
  const [inputs, setInputs] = useState(defaults);
  const [selected, setSelected] = useState<Mode>("virtual");
  const report = useMemo(() => preview(inputs), [inputs]);
  const actual = report.pressureBalance?.actual;
  const mode = actual ? selected : "virtual";
  const warnings = [];
  if (!actual)
    warnings.push(
      report.diagnostics.includes("pressure:fixed_losses_exceed_spp")
        ? "Fixed pressure losses exceed standpipe pressure. Increase SPP to view Actual results."
        : "Actual pressure losses are unavailable for these inputs.",
    );
  if (report.diagnostics.includes("slip:unsupported:transitional_flow"))
    warnings.push(
      "Slip velocity is unavailable in transitional flow. Affected transport and corrected ECD values are blank.",
    );
  else if (report.diagnostics.includes("slip:cuttings_lighter_than_mud"))
    warnings.push(
      "Cuttings are lighter than the mud. The settling model cannot calculate slip velocity.",
    );
  else if (report.cuttingsTravelMinutes == null)
    warnings.push(
      "Cuttings transport to the surface cannot be calculated for all intervals. Check the net velocity under Hole cleaning.",
    );

  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Hydraulics
            </h1>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
              Sample data
            </span>
          </div>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            Vertical well · {display(report.ecd.td?.depthFt)} ft TD ·{" "}
            {bit.bitDiameterIn} in bit · {bit.nozzles[0].count} ×{" "}
            {bit.nozzles[0].size}/32 in nozzles
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <fieldset
            className="flex rounded-lg border bg-zinc-100 p-0.5"
            aria-label="Pressure model"
          >
            {(["virtual", "actual"] as const).map((value) => (
              <Button
                key={value}
                variant="ghost"
                size="sm"
                disabled={value === "actual" && !actual}
                aria-pressed={mode === value}
                className="rounded-md px-4 text-muted-foreground capitalize aria-pressed:bg-background aria-pressed:text-emerald-900 aria-pressed:shadow-xs"
                onClick={() => setSelected(value)}
              >
                {value}
              </Button>
            ))}
          </fieldset>
          <EditInputs inputs={inputs} apply={setInputs} />
        </div>
      </header>
      {warnings.length > 0 && (
        <output className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            {warnings.map((message) => (
              <span className="block" key={message}>
                {message}
              </span>
            ))}
          </span>
        </output>
      )}
      <section className={card}>
        <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {(
            [
              ["Flow rate", inputs.flow, "gpm", Waves],
              ["Standpipe pressure", inputs.pressure, "psi", Gauge],
              ["Mud weight", inputs.weight, "ppg", Droplets],
              [
                "Bottoms up",
                report.circulation.bottomsUp.minutes,
                "min",
                Timer,
              ],
            ] as const
          ).map(([label, value, unit, Icon]) => (
            <div key={label} className="bg-background p-4">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-4 shrink-0 text-emerald-800" />
                {label}
              </dt>
              <dd className="mt-2 text-lg font-semibold tabular-nums">
                {display(value)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {unit}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Pressure report={report} mode={mode} />
        <Density report={report} mode={mode} />
      </div>
      <Details report={report} mode={mode} />
    </section>
  );
}
