"use client";
import { useQuery } from "@tanstack/react-query";
import { StringLengthWarning } from "@/components/equipment/string-length-warning";
import { Results } from "@/components/records/results";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { fmt } from "@/lib/equipment";
import { resultsQuery, type Scope } from "@/lib/records";

function Circulation({ scope }: { scope: Scope }) {
  const query = useQuery(resultsQuery(scope));
  if (!query.data) return <Loading query={query} />;
  const { hydraulics, pumps, pits } = query.data;
  const { circulation: c, assembly, annularBbl, intervals } = hydraulics;
  const legs = [
    ["Surface to bit", assembly.inserted?.internalBbl, c.down],
    ["Bottoms up", annularBbl, c.bottomsUp],
    ["In hole", c.inHoleBbl, c.inHole],
    ["Surface turnover", pits.onLoopBbl, c.turnover],
    ["Total circulation", c.tctBbl, c.tct],
  ] as const;
  return (
    <>
      <StringLengthWarning assembly={assembly} />
      <Summary
        items={[
          ["Loop flow", fmt(pumps.loopGpm), "gpm"],
          ["On-loop volume", fmt(pits.onLoopBbl), "bbl"],
          ["Bottoms up", fmt(c.bottomsUp.minutes), "min"],
          ["Total circulation", fmt(c.tct.minutes), "min"],
        ]}
      />
      {!pumps.loopGpm && (
        <p className="text-sm text-amber-800">
          Check pump routing, liner diameter, efficiency and speed. Travel times
          require positive loop flow.
        </p>
      )}
      <Results
        title="Travel times"
        link={["/pump-readings", "Pump readings"]}
        empty="No travel data."
        columns={[
          ["Path"],
          ["Volume", "bbl"],
          ["Minutes", "min"],
          ["Hours", "h"],
          ["Total strokes", "stk"],
        ]}
        rows={legs.map(([name, vol, leg]) => ({
          id: name,
          cells: [name, vol, leg.minutes, leg.hours, leg.totalStrokes],
        }))}
      />
      <Results
        title="Flow by interval"
        link={["/geometry", "View geometry"]}
        empty="Check saved wellbore coverage, bit depth and drill string dimensions."
        columns={[
          ["Interval"],
          ["Top MD", "ft"],
          ["Bottom MD", "ft"],
          ["Length", "ft"],
          ["Inside pipe", "ft/min"],
          ["Annular velocity", "ft/min"],
          ["Annular volume", "bbl"],
          ["Return time", "min"],
        ]}
        rows={(intervals ?? []).map((r, i) => ({
          id: String(r.topFt),
          cells: [
            i + 1,
            r.topFt,
            r.bottomFt,
            r.lengthFt,
            r.internal?.ftMin,
            r.annular.ftMin,
            r.volumeBbl,
            r.returnMinutes,
          ],
        }))}
      />
    </>
  );
}
export default function CirculationPage() {
  return (
    <Workspace
      title="Circulation"
      description="Flow and travel times from saved pump, pit and string data."
    >
      {(scope) => <Circulation scope={scope} />}
    </Workspace>
  );
}
