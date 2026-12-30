import { calculateRheology } from "@daily-drilling-report/calc";
import { Input } from "@/components/ui/input";
import { fmt } from "@/lib/equipment";
import { type Field, measurements, sampleValues } from "../_lib/model";
import type { MudEditor } from "../_lib/use-mud-editor";

export function SampleFields({
  editor,
  change,
}: {
  editor: MudEditor;
  change: (field: Field, value: string) => void;
}) {
  const { sample, selected, index, errors } = editor;
  const path = `rows.${index}.samples.${selected.samples.indexOf(sample)}`;
  const values = sampleValues(sample ?? {});
  const { pvCp, ypLbPer100Ft2, binghamNonnegative } = calculateRheology({
    rpm_600: values.rpm_600,
    rpm_300: values.rpm_300,
  });

  function inputs(group: keyof typeof measurements) {
    return measurements[group].map(([field, label, unit]) => {
      const error = errors.get(`${path}.${field}`);
      return (
        <div key={field} className="min-w-0 space-y-1.5">
          <label htmlFor={field} className="block text-[13px] font-medium">
            {label}
          </label>
          <div className="flex items-center rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[input[aria-invalid=true]]:border-destructive">
            <Input
              id={field}
              aria-invalid={!!error}
              aria-describedby={unit ? `${field}-unit` : undefined}
              aria-errormessage={error ? `${field}-error` : undefined}
              className="h-9 min-w-0 flex-1 scroll-mt-72 scroll-mb-36 border-0 pr-1 tabular-nums focus-visible:ring-0 aria-invalid:ring-0"
              placeholder="—"
              inputMode="decimal"
              value={sample?.[field] ?? ""}
              onChange={(e) => change(field, e.target.value)}
              onFocus={(e) => {
                e.target.select();
                e.target.scrollIntoView({ block: "nearest" });
              }}
              onBlur={editor.endEdit}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                const inputs = Array.from(
                  event.currentTarget.form?.querySelectorAll("input") ?? [],
                );
                inputs[
                  inputs.indexOf(event.currentTarget) +
                    (event.shiftKey ? -1 : 1)
                ]?.focus();
              }}
            />
            {unit && (
              <span
                id={`${field}-unit`}
                className="shrink-0 pr-2.5 text-xs text-muted-foreground"
              >
                {unit}
              </span>
            )}
          </div>
          {error && (
            <p id={`${field}-error`} className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      );
    });
  }
  return (
    <form
      className="@container divide-y"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="grid gap-4 p-4 @3xl:grid-cols-[2fr_1fr] @3xl:gap-6">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Sample details</h3>
          <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
            {inputs("basic")}
          </div>
        </section>
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Gel strength</h3>
          <div className="grid grid-cols-2 gap-3">{inputs("gel")}</div>
        </section>
      </div>
      <section className="space-y-3 p-4">
        <h3 className="text-sm font-semibold">Dial readings</h3>
        <div className="grid grid-cols-2 gap-3 @md:grid-cols-5">
          {inputs("dial")}
        </div>
        <div
          className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-950 tabular-nums"
          aria-live="polite"
        >
          <span>
            Plastic viscosity (PV) <strong className="ml-1">{fmt(pvCp)}</strong>{" "}
            cP
          </span>
          <span>
            Yield point (YP){" "}
            <strong className="ml-1">{fmt(ypLbPer100Ft2)}</strong> lb/100 ft²
          </span>
          {pvCp === null && (
            <span className="text-xs text-emerald-800">
              Enter 600 and 300 rpm to calculate.
            </span>
          )}
          {binghamNonnegative === false && (
            <span className="text-xs text-amber-900">
              Negative PV or YP. Check the 600 and 300 rpm readings.
            </span>
          )}
        </div>
      </section>
      <section className="space-y-3 p-4">
        <h3 className="text-sm font-semibold">Filtration &amp; chemistry</h3>
        <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @3xl:grid-cols-5">
          {inputs("chemistry")}
        </div>
      </section>
    </form>
  );
}
