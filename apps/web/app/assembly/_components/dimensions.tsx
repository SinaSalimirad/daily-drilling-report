import { numeric } from "@/app/wellbore/_lib/model";
import { gridStyles } from "@/components/grid-styles";
import { Input } from "@/components/ui/input";
import { TableCell } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { fmt } from "@/lib/equipment";
import { cn } from "@/lib/utils";
import type { Part } from "@/types/equipment.type";

const fields = ["name", "length", "od", "bore"] as const;
const labels = {
  name: "Component name",
  length: "Length",
  od: "OD",
  bore: "ID",
};
export const fieldId = (id: string, key: string) => `assembly-${id}-${key}`;
export const columns = fields.map((id) => ({ id, label: labels[id] }));
export function combine(parts: Part[]) {
  const common = (key: "od" | "bore") =>
    parts.every((p) => numeric(p[key]) === numeric(parts[0][key]))
      ? parts[0][key]
      : "Varies";
  const lengths = parts.map((p) => numeric(p.length));
  return {
    length: lengths.every((n) => n !== null && n > 0)
      ? String(
          Number(lengths.reduce<number>((s, n) => s + (n ?? 0), 0).toFixed(4)),
        )
      : "",
    od: common("od"),
    bore: common("bore"),
  };
}
export function Dimensions({
  row,
  number,
  component = false,
  errors,
  change,
  endEdit,
  paste,
}: {
  row: Part;
  number: string;
  component?: boolean;
  errors: ReadonlyMap<string, { message: string }>;
  change: (patch: Partial<Part>, group?: string) => void;
  endEdit: () => void;
  paste: (column: number, text: string) => void;
}) {
  return fields.slice(component ? 0 : 1).map((key) => {
    const id = fieldId(row.id, key);
    const error = errors.get(id);
    return (
      <TableCell
        key={key}
        colSpan={key === "name" ? 2 : 1}
        className={cn(
          gridStyles.cell,
          key === "name"
            ? "@max-[850px]:w-[calc(100%-124px)]"
            : "@max-[850px]:w-1/3",
          error && "bg-red-50",
        )}
      >
        {key !== "name" && (
          <span className="hidden text-[11px] text-muted-foreground @max-[850px]:block">
            {labels[key]} ({key === "length" ? "ft" : "in"})
          </span>
        )}
        <Input
          value={row[key]}
          required={key !== "bore"}
          aria-label={`${labels[key]}, ${component ? "component" : "tool"} ${number}`}
          data-name={key === "name"}
          placeholder={key === "name" ? "Component name" : "—"}
          inputMode={key === "name" ? "text" : "decimal"}
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          title={error?.message}
          className={cn(
            gridStyles.input,
            error &&
              "bg-red-50 text-red-900 focus-visible:bg-red-50 aria-invalid:ring-red-400",
            "data-[name=true]:text-left data-[name=true]:pl-4.5",
          )}
          onFocus={(e) => e.target.select()}
          onBlur={endEdit}
          onChange={(e) => change({ [key]: e.target.value }, row.id + key)}
          onPaste={(e) => {
            const text = e.clipboardData
              .getData("text/plain")
              .replace(/\r\n?/g, "\n")
              .replace(/\n$/, "");
            if (!/[\t\n]/.test(text)) return;
            e.preventDefault();
            try {
              paste(fields.indexOf(key), text);
            } catch (error) {
              toast.add({
                type: "error",
                title: error instanceof Error ? error.message : "Paste failed",
              });
            }
          }}
        />
      </TableCell>
    );
  });
}
export function Combined({ parts }: { parts: Part[] }) {
  const values = combine(parts);
  return [values.length, values.od, values.bore].map((v, i) => (
    <TableCell
      key={fields[i + 1]}
      className={cn(
        gridStyles.cell,
        "tabular-nums @max-[850px]:w-1/3 @max-[850px]:py-2",
      )}
    >
      <span className="hidden text-[11px] text-muted-foreground @max-[850px]:block">
        {labels[fields[i + 1]]} ({i === 0 ? "ft" : "in"})
      </span>
      {v === "Varies" ? v : fmt(numeric(v))}
    </TableCell>
  ));
}
