"use client";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWells } from "@/components/wells/well-queries";

const storageKey = "dmr.activeWellId";

export function WellSelector() {
  const { data: wells, isError, refetch } = useWells();
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    try {
      setSelected(localStorage.getItem(storageKey));
    } catch {
      // Storage may be disabled in a private window.
    }
  }, []);

  if ((!wells && isError) || wells?.length === 0) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="min-w-0 shrink rounded-[4px] text-xs font-normal text-white/90"
        aria-label="Retry loading wells"
        onClick={() => void refetch()}
      >
        <span className="truncate">
          {isError ? "Wells unavailable" : "No wells"}
        </span>
        <RefreshCw aria-hidden="true" />
      </Button>
    );
  }
  const options =
    wells?.map((well) => ({ value: well.id, label: well.name })) ?? [];
  return (
    <Select
      items={options}
      value={wells?.some((well) => well.id === selected) ? selected : null}
      onValueChange={(id) => {
        setSelected(id);
        try {
          if (id) localStorage.setItem(storageKey, id);
          else localStorage.removeItem(storageKey);
        } catch {
          // Keep the in-memory selection for this visit.
        }
      }}
    >
      <SelectTrigger
        aria-label="Active well"
        disabled={!wells}
        className="min-w-0 max-w-[40vw] rounded-[4px] border-white/25 bg-white/10 text-white data-placeholder:text-white/90 sm:max-w-52 [&_svg]:text-white"
      >
        <SelectValue
          className="min-w-0 truncate"
          placeholder={wells ? "Select well" : "Loading wells…"}
        />
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-max max-w-[min(90vw,22rem)] min-w-48"
      >
        {options.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            <span className="whitespace-normal break-all">{label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
