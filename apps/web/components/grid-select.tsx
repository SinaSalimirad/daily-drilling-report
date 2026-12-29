"use client";
import { gridStyles } from "@/components/grid-styles";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Props<T extends string> = {
  id?: string;
  name: string;
  value: T | null;
  placeholder?: string;
  invalid?: boolean;
  options: readonly T[];
  label: (value: T) => string;
  description?: (value: T) => string;
  onChange: (value: T) => void;
};

export function GridSelect<T extends string>({
  id,
  name,
  value,
  placeholder,
  invalid,
  options,
  label,
  description,
  onChange,
}: Props<T>) {
  const display = value === null ? placeholder : label(value);
  return (
    <Select
      required
      value={value}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next);
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={name}
        title={display}
        aria-invalid={invalid}
        className={cn(
          gridStyles.select,
          "hover:bg-emerald-50 aria-expanded:bg-emerald-50 aria-expanded:text-emerald-950",
        )}
      >
        <SelectValue className="min-w-0" placeholder={placeholder}>
          <span className="truncate">{display}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        sideOffset={5}
        className="w-64 max-w-(--available-width) max-h-[min(16rem,var(--available-height))] overscroll-contain rounded-xl border p-1 shadow-lg ring-0"
      >
        {options.map((option) => (
          <SelectItem
            key={option}
            value={option}
            aria-label={label(option)}
            className="cursor-pointer rounded-lg py-2 pl-2.5 text-[13px] data-highlighted:bg-zinc-100 data-selected:bg-emerald-50 data-selected:font-medium data-selected:text-emerald-900 data-selected:data-highlighted:bg-emerald-100"
          >
            <span className="grid gap-0.5 text-left">
              {label(option)}
              {description && (
                <span className="text-xs font-normal text-muted-foreground">
                  {description(option)}
                </span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
