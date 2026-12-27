import { GridSelect } from "@/components/grid-select";
import { gridStyles } from "@/components/grid-styles";
import { Input } from "@/components/ui/input";
import { TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { label } from "../_lib/grid";
import { columns } from "../_lib/model";
import type { CellsProps } from "../_types/grid";

export function focusCell(row: number, col = 0) {
  const target = document.getElementById(`section-${row}-${col}`);
  target?.focus();
}
export function Cells({ row, errors, change, paste, endEdit }: CellsProps) {
  const { index } = row;
  return row.getVisibleCells().map((cell, col) => {
    const { id, label: title, disabled, options } = columns[col];
    const value = cell.getValue<string>();
    const name = `${title}, row ${index + 1}`;
    const error = errors.get(row.id + id);
    const fieldId = `section-${index}-${col}`;
    return (
      <TableCell
        key={cell.id}
        className={cn(
          gridStyles.cell,
          col >= 7 && gridStyles.secondaryCell,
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
        {disabled?.(row.original) ? (
          <span className="text-muted-foreground">—</span>
        ) : options ? (
          <GridSelect
            id={fieldId}
            name={name}
            options={options}
            value={value}
            label={label}
            onChange={(next) => change(id, next)}
          />
        ) : (
          <Input
            id={fieldId}
            aria-label={name}
            aria-invalid={!!error}
            title={error}
            placeholder="—"
            inputMode={id === "grade" ? "text" : "decimal"}
            className={gridStyles.input}
            value={value}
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
