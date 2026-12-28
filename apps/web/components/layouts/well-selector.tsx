"use client";
import { RefreshCw } from "lucide-react";

import { useReport } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveWell } from "@/hooks/use-active-well";

export function WellSelector() {
  const { open } = useReport();
  const { data: wells, well, select, isError, refetch } = useActiveWell();
  if (!wells && isError) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="min-w-0 shrink rounded-[4px] text-xs font-normal text-white/90"
        aria-label="Retry loading wells"
        onClick={() => void refetch()}
      >
        <span className="truncate">Wells unavailable</span>
        <RefreshCw aria-hidden="true" />
      </Button>
    );
  }
  const options =
    wells?.map((well) => ({ value: well.id, label: well.name })) ?? [];
  return (
    <Select
      items={options}
      value={well?.id ?? null}
      onValueChange={(id) => {
        if (id !== well?.id) open(null);
        select(id);
      }}
    >
      <SelectTrigger
        aria-label="Active well"
        disabled={!wells?.length}
        className="w-48 min-w-0 max-w-[40vw] bg-background text-foreground"
      >
        <SelectValue
          className="min-w-0 truncate"
          placeholder={
            !wells
              ? "Loading wells…"
              : wells.length
                ? "Select well"
                : "No wells"
          }
        />
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-max max-w-[min(90vw,22rem)] min-w-48"
      >
        <SelectGroup>
          {options.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              <span className="whitespace-normal break-all">{label}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
