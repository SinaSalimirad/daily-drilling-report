"use client";
import {
  calculatePowerLawRheology,
  calculateRheology,
} from "@daily-drilling-report/calc";
import { useQuery } from "@tanstack/react-query";
import { Results } from "@/components/records/results";
import { Loading, Summary, Workspace } from "@/components/records/workspace";
import { fmt } from "@/lib/equipment";
import { muds, type Scope } from "@/lib/records";

function Samples({ scope }: { scope: Scope }) {
  const query = useQuery(muds.query(scope));
  if (!query.data) return <Loading query={query} />;
  const samples = query.data.rows.flatMap((m, i) =>
    m.samples.map((s, j) => {
      const values = {
        rpm_600: s.rpm_600,
        rpm_300: s.rpm_300,
        rpm_100: s.rpm_100,
        rpm_3: s.rpm_3,
      };
      return {
        ...s,
        ...calculateRheology(values),
        ...calculatePowerLawRheology(values),
        name: `${i + 1} · ${m.mud_type ?? "Untyped mud"} · #${j + 1}`,
      };
    }),
  );
  const target = samples.find((s) => s.selected_for_hydraulics);
  return (
    <>
      <Summary
        items={[
          ["Samples", samples.length],
          ["Selected sample", target?.name],
          ["Plastic viscosity", fmt(target?.pvCp), "cP"],
          ["Yield point", fmt(target?.ypLbPer100Ft2), "lb/100 ft²"],
        ]}
      />
      <Results
        title="Rheology by sample"
        link={["/mud-properties", "Edit samples"]}
        empty="Add a sample in Mud properties to calculate rheology."
        columns={[
          ["Mud / sample"],
          ["Depth", "m"],
          ["600 rpm"],
          ["300 rpm"],
          ["100 rpm"],
          ["3 rpm"],
          ["PV", "cP"],
          ["YP", "lb/100 ft²"],
          ["np"],
          ["Kp", "dyn·sⁿ/cm²"],
          ["na"],
          ["Ka", "dyn·sⁿ/cm²"],
        ]}
        rows={samples.map((s) => ({
          id: s.id,
          cells: [
            <span
              key={s.id}
              className={
                s.selected_for_hydraulics
                  ? "font-semibold text-emerald-800"
                  : ""
              }
            >
              {s.name}
              {s.selected_for_hydraulics && " · Selected"}
            </span>,
            s.depth,
            s.rpm_600,
            s.rpm_300,
            s.rpm_100,
            s.rpm_3,
            s.pvCp,
            s.ypLbPer100Ft2,
            s.np,
            s.kp,
            s.na,
            s.ka,
          ],
        }))}
      />
      {samples.some((s) => s.binghamNonnegative === false) && (
        <p role="alert" className="text-sm text-amber-800">
          Negative PV or YP detected. Review the 600 and 300 rpm readings.
        </p>
      )}
    </>
  );
}
export default function Rheology() {
  return (
    <Workspace
      title="Rheology"
      description="Bingham and power-law parameters from each saved mud sample."
    >
      {(scope) => <Samples scope={scope} />}
    </Workspace>
  );
}
