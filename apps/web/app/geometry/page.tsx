"use client";
import { useQuery } from "@tanstack/react-query";
import { StringLengthWarning } from "@/components/equipment/string-length-warning";
import { Results } from "@/components/records/results";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { fmt } from "@/lib/equipment";
import { resultsQuery, type Scope } from "@/lib/records";

function Geometry({ scope }: { scope: Scope }) {
  const query = useQuery(resultsQuery(scope));
  if (!query.data) return <Loading query={query} />;
  const { bore, assembly, annularBbl } = query.data.hydraulics;
  const string = assembly.inserted;
  return (
    <>
      <StringLengthWarning assembly={assembly} />
      <Summary
        items={[
          ["Hole volume to TD", fmt(bore.toTotal?.volumeBbl), "bbl"],
          ["Internal volume", fmt(string?.internalBbl), "bbl"],
          ["Steel displacement", fmt(string?.steelBbl), "bbl"],
          ["Closed displacement", fmt(string?.closedBbl), "bbl"],
        ]}
      />
      <Results
        title="Accessible wellbore"
        link={["/wellbore", "Edit wellbore"]}
        empty="Check actual wellbore coverage, return depth and total MD."
        columns={[
          ["Interval"],
          ["Top MD", "ft"],
          ["Bottom MD", "ft"],
          ["Length", "ft"],
          ["Bore ID", "in"],
          ["Flow area", "in²"],
          ["Capacity", "bbl/ft"],
          ["Volume", "bbl"],
        ]}
        rows={(bore.toTotal?.intervals ?? []).map((r, i) => ({
          id: String(r.topFt),
          cells: [
            i + 1,
            r.topFt,
            r.bottomFt,
            r.lengthFt,
            r.diameterIn,
            r.areaIn2,
            r.capacityBblFt,
            r.volumeBbl,
          ],
        }))}
      />
      <Results
        title="Submerged string"
        link={["/assembly", "Edit assembly"]}
        empty="Set bit and surface return MD, then check the drill string dimensions."
        columns={[
          ["Interval"],
          ["Top MD", "ft"],
          ["Bottom MD", "ft"],
          ["OD", "in"],
          ["ID", "in"],
          ["Internal", "bbl"],
          ["Steel", "bbl"],
          ["Closed", "bbl"],
        ]}
        rows={(string?.parts ?? []).map((p, i) => ({
          id: p.id,
          cells: [
            i + 1,
            p.topFt,
            p.bottomFt,
            p.odIn,
            p.idIn,
            p.internalBbl,
            p.steelBbl,
            p.closedBbl,
          ],
        }))}
      />
      <Summary
        items={[
          ["Shoe MD", fmt(bore.toTotal?.shoeFt), "ft"],
          ["Hole volume to bit", fmt(bore.toBit?.volumeBbl), "bbl"],
          ["Annulus", fmt(annularBbl), "bbl"],
          ["Below bit", fmt(bore.belowBit?.volumeBbl), "bbl"],
        ]}
      />
    </>
  );
}
export default function GeometryPage() {
  return (
    <Workspace
      title="Geometry"
      description="Hole volumes and displacements from saved wellbore and drill string dimensions."
    >
      {(scope) => <Geometry scope={scope} />}
    </Workspace>
  );
}
