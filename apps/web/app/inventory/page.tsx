"use client";
import { useQuery } from "@tanstack/react-query";
import { label } from "@/app/wellbore/_lib/grid";
import { Results } from "@/components/records/results";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { fmt } from "@/lib/equipment";
import { muds, pits, resultsQuery, type Scope } from "@/lib/records";

function Inventory({ scope }: { scope: Scope }) {
  const query = useQuery(resultsQuery(scope));
  const names = useQuery(pits.query(scope));
  const fluids = useQuery(muds.query(scope));
  if (!query.data) return <Loading query={query} />;
  if (!names.data) return <Loading query={names} />;
  if (!fluids.data) return <Loading query={fluids} />;
  const result = query.data.pits;
  const pitNames = new Map(names.data.rows.map((r) => [r.id, r.name]));
  const mudNames = new Map(
    fluids.data.rows.map((r, i) => [
      r.id,
      `${i + 1} · ${r.mud_type ?? "Untyped mud"}`,
    ]),
  );
  const mud = (id: string | null) =>
    id ? (mudNames.get(id) ?? "Unknown mud") : "Unassigned";
  return (
    <>
      <Summary
        items={[
          ["Capacity", fmt(result.capacityBbl), "bbl"],
          ["Occupied", fmt(result.occupiedBbl), "bbl"],
          ["Free capacity", fmt(result.freeBbl), "bbl"],
          ["On loop", fmt(result.onLoopBbl), "bbl"],
          ["Active", fmt(result.activeBbl), "bbl"],
          ["Reserved", fmt(result.reserveBbl), "bbl"],
          ["Other fluids", fmt(result.otherBbl), "bbl"],
          ["Fluid mass", fmt(result.massTonnes), "t"],
        ]}
      />
      <Results
        title="Surface storage"
        link={["/pit-readings", "Edit pit readings"]}
        empty="Add a pit to see its storage and fluid mass."
        columns={[
          ["Pit"],
          ["Status"],
          ["Mud"],
          ["Capacity", "bbl"],
          ["Occupied", "bbl"],
          ["Free", "bbl"],
          ["Fill", "%"],
          ["Mass", "t"],
        ]}
        rows={result.pits.map((p) => ({
          id: p.id,
          cells: [
            pitNames.get(p.id),
            p.status ? label(p.status) : null,
            p.mudId ? mud(p.mudId) : null,
            p.capacityBbl,
            p.volumeBbl,
            p.freeBbl,
            p.fillPercent,
            p.massTonnes,
          ],
        }))}
      />
      <Results
        title="Inventory by mud"
        link={["/mud", "Manage muds"]}
        empty="Add drilling fluids to group saved volumes by mud."
        columns={[
          ["Mud"],
          ["Pits"],
          ["Active", "bbl"],
          ["Reserved", "bbl"],
          ["Other", "bbl"],
          ["On loop", "bbl"],
          ["Mass", "t"],
        ]}
        rows={result.groups.map((g) => ({
          id: g.mudId ?? "none",
          cells: [
            mud(g.mudId),
            g.count,
            g.activeBbl,
            g.reserveBbl,
            g.otherBbl,
            g.onLoopBbl,
            g.massTonnes,
          ],
        }))}
      />
      <p className="text-xs text-muted-foreground">
        On-loop mud is included in active volume. Missing readings leave
        dependent totals blank.
      </p>
    </>
  );
}
export default function InventoryPage() {
  return (
    <Workspace
      title="Inventory"
      description="Surface pit capacity, stored fluids and circulating mud."
    >
      {(scope) => <Inventory scope={scope} />}
    </Workspace>
  );
}
