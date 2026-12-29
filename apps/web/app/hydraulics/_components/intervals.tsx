import { gridStyles as grid } from "@/components/grid-styles";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { display, type Mode, type Report } from "../_lib/preview";

const names: Record<string, string> = {
  uniform: "Drill pipe",
  heavy: "Heavy weight drill pipe",
  collar: "Drill collar",
  motor: "Mud motor",
};

const depths = [
  ["Top MD", "ft"],
  ["Bottom MD", "ft"],
  ["Length", "ft"],
];
const flowColumns = [
  ["Velocity", "ft/min"],
  ["Viscosity", "cP"],
  ["Reynolds", "Re"],
  ["Regime", ""],
  ["Loss", "psi"],
  ["Share", "%"],
];
const transportColumns = [
  ["Velocity", "ft/min"],
  ["Slip", "ft/min"],
  ["Net velocity", "ft/min"],
  ["Efficiency", "%"],
  ["Concentration", "%"],
  ["Travel time", "min"],
];

export function Intervals({
  view,
  report,
  mode,
}: {
  view: "annulus" | "string" | "cleaning";
  report: Report;
  mode: Mode;
}) {
  const cleaning = view === "cleaning";
  const pressure = report.pressureBalance?.[mode];
  const loss =
    view === "string" ? pressure?.drillStringPsi : pressure?.annularPsi;
  const intervals = report.intervals ?? [];
  return (
    <>
      <Table className="min-w-[950px] border-separate border-spacing-0 text-[13px] tabular-nums">
        <TableHeader className={grid.header}>
          <TableRow>
            <TableHead
              rowSpan={2}
              className="sticky left-0 bg-zinc-50 pl-4 text-left!"
            >
              Component
            </TableHead>
            <TableHead colSpan={3} className={grid.primaryGroup}>
              Interval
            </TableHead>
            <TableHead
              colSpan={cleaning ? 6 : 4}
              className={grid.secondaryGroup}
            >
              {cleaning
                ? "Cuttings transport"
                : view === "annulus"
                  ? "Annular flow"
                  : "Internal flow"}
            </TableHead>
            {!cleaning && (
              <TableHead
                colSpan={2}
                className={cn(grid.primaryGroup, "capitalize")}
              >
                {mode} pressure
              </TableHead>
            )}
          </TableRow>
          <TableRow>
            {[...depths, ...(cleaning ? transportColumns : flowColumns)].map(
              ([name, unit]) => (
                <TableHead key={name} className={cn(grid.column, "px-2")}>
                  {name}
                  <span className={grid.unit}>{unit}</span>
                </TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody className="[&_td]:h-11 [&_td]:border-b [&_td]:border-l [&_td]:text-center [&_td:first-child]:border-l-0 [&_td:first-child]:pl-4 [&_td:first-child]:text-left [&_tr:last-child_td]:border-b-0">
          {intervals.map((row) => {
            const flow = view === "string" ? row.internal : row.annular;
            const transport = row.annular?.cuttingsTransport;
            const regime = flow?.flowRegime;
            return (
              <TableRow key={row.topFt}>
                <TableCell className="sticky left-0 bg-background max-lg:max-w-36 max-lg:whitespace-normal">
                  {names[row.partId] ?? row.partId}
                  <span className="block text-[11px] text-muted-foreground lg:hidden">
                    {display(row.topFt)}–{display(row.bottomFt)} ft
                  </span>
                </TableCell>
                <TableCell>{display(row.topFt)}</TableCell>
                <TableCell>{display(row.bottomFt)}</TableCell>
                <TableCell>{display(row.lengthFt)}</TableCell>
                <TableCell>{display(flow?.ftMin)}</TableCell>
                {cleaning ? (
                  <>
                    <TableCell>
                      {display(row.annular?.slipVelocity?.ftMin)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        transport?.ftMin != null &&
                          transport.ftMin <= 0 &&
                          "text-destructive",
                      )}
                    >
                      {display(transport?.ftMin)}
                    </TableCell>
                    <TableCell>
                      {display(transport?.efficiencyPercent)}
                    </TableCell>
                    <TableCell>
                      {display(transport?.concentrationPercent, 4)}
                    </TableCell>
                    <TableCell>{display(transport?.travelMinutes)}</TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>{display(flow?.effectiveViscosityCp)}</TableCell>
                    <TableCell>{display(flow?.reynoldsNumber, 0)}</TableCell>
                    <TableCell>
                      {regime ? (
                        <span
                          className={cn(
                            "inline-block rounded-md px-2 py-0.5 text-xs font-medium capitalize",
                            regime === "laminar"
                              ? "bg-emerald-50 text-emerald-800"
                              : regime === "turbulent"
                                ? "bg-sky-50 text-sky-800"
                                : "bg-amber-50 text-amber-800",
                          )}
                        >
                          {regime}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {display(
                        mode === "actual"
                          ? flow?.actualPressureLossPsi
                          : flow?.pressureLossPsi,
                      )}
                    </TableCell>
                    <TableCell>
                      {display(
                        mode === "actual"
                          ? flow?.actualPressureLossPercent
                          : flow?.pressureLossPercent,
                      )}
                    </TableCell>
                  </>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <footer className={grid.footer}>
        <span>{intervals.length} intervals</span>
        <span>
          {cleaning
            ? `Cuttings travel time ${display(report.cuttingsTravelMinutes)} min`
            : `Total loss ${display(loss)} psi`}
        </span>
      </footer>
    </>
  );
}
