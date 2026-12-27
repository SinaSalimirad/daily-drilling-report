import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { label } from "../_lib/grid";
import { columns } from "../_lib/model";
import type { CellsProps } from "../_types/grid";

export function focusCell(row: number, col = 0) {
  const target = document.getElementById(`section-${row}-${col}`);
  target?.focus();
}
export function Cells({
  row,
  index,
  errors,
  change,
  paste,
  endEdit,
}: CellsProps) {
  return columns.map(({ id, label: title, disabled, options }, col) => {
    const name = `${title}, row ${index + 1}`;
    const error = errors.get(row.id + id);
    const fieldId = `section-${index}-${col}`;
    return (
      <TableCell
        key={id}
        className={cn(
          "border-l p-0 text-center",
          col >= 7 && "bg-sky-50/40",
          error && "bg-red-50",
        )}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text/plain");
          if (options || /[\t\n\r]/.test(text)) {
            e.preventDefault();
            paste(col, text);
          }
        }}
      >
        {disabled?.(row) ? (
          <span className="text-muted-foreground">—</span>
        ) : options ? (
          <Select
            value={row.section_type}
            onValueChange={(v) => {
              if (v) change(id, v);
            }}
          >
            <SelectTrigger
              id={fieldId}
              aria-label={name}
              className="w-full rounded-none border-0 shadow-none focus-visible:ring-inset data-[size=default]:h-11"
            >
              <SelectValue>{label(row.section_type)}</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {options.map((v) => (
                  <SelectItem key={v} value={v}>
                    {label(v)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : (
          <Input
            id={fieldId}
            aria-label={name}
            aria-invalid={!!error}
            title={error}
            placeholder="—"
            inputMode={id === "grade" ? "text" : "decimal"}
            className="h-11 rounded-none border-0 px-1 text-center tabular-nums shadow-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-inset aria-invalid:ring-2 aria-invalid:ring-inset md:text-[13px]"
            value={row[id]}
            onFocus={(e) => e.target.select()}
            onBlur={endEdit}
            onChange={(e) => change(id, e.target.value, true)}
            onKeyDown={(e) => {
              const field = e.currentTarget;
              const key = e.key;
              if (key === "Enter" || key === "ArrowDown" || key === "ArrowUp") {
                e.preventDefault();
                focusCell(
                  index +
                    (key === "ArrowUp" || (key === "Enter" && e.shiftKey)
                      ? -1
                      : 1),
                  col,
                );
              } else if (
                (key === "ArrowLeft" && field.selectionStart === 0) ||
                (key === "ArrowRight" &&
                  field.selectionEnd === field.value.length)
              ) {
                e.preventDefault();
                focusCell(index, col + (key === "ArrowLeft" ? -1 : 1));
              }
            }}
          />
        )}
      </TableCell>
    );
  });
}
