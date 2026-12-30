import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { fmt, type Result } from "@/lib/equipment";

export function StringLengthWarning({
  assembly,
  editing = false,
}: {
  assembly: Pick<Result["assembly"], "configured" | "lengthDifferenceFt">;
  editing?: boolean;
}) {
  const { configured, lengthDifferenceFt: difference } = assembly;
  const length = configured.lengthFt;
  if (!difference || !length) return null;
  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 ${editing ? "mx-4 mb-4" : ""}`}
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-semibold tabular-nums">
          String length is {fmt(Math.abs(difference))} ft{" "}
          {difference > 0 ? "longer" : "shorter"} than Bit MD.
        </p>
        <p className="mt-1 text-xs tabular-nums">
          Total string length {fmt(length)} ft · Bit MD{" "}
          {fmt(length - difference)} ft
        </p>
        <p className="mt-1 text-xs">
          Check Bit MD and the tool lengths to restore submerged volumes and
          circulation results.{" "}
          {!editing && (
            <Link className="font-semibold underline" href="/assembly">
              Edit assembly
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
