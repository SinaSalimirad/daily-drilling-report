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

type Well = { id: string; name: string };
const storageKey = "dmr.activeWellId";

export function WellSelector() {
  const [wells, setWells] = useState<Well[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/wells", {
          signal: controller.signal,
          cache: attempt ? "reload" : "default",
        });
        if (!response.ok) throw new Error("Wells unavailable");
        const rows: Well[] = await response.json();
        if (controller.signal.aborted) return;
        setWells(rows);
        try {
          const saved = localStorage.getItem(storageKey);
          if (rows.some((row) => row.id === saved)) setSelected(saved);
        } catch {
          // Storage may be disabled in a private window.
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt]);

  if (failed || wells?.length === 0) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="min-w-0 shrink rounded-[4px] text-xs font-normal text-white/90"
        aria-label="Retry loading wells"
        onClick={() => {
          setFailed(false);
          setWells(null);
          setAttempt((n) => n + 1);
        }}
      >
        <span className="truncate">
          {failed ? "Wells unavailable" : "No wells"}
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
      value={selected}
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
