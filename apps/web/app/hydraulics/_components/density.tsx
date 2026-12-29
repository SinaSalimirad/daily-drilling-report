import { useState } from "react";
import { card, heading } from "@/components/equipment/geometry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { display, type Mode, type Report } from "../_lib/preview";

// Schematic of the two depth references in the vertical sample well.
function WellProfile() {
  return (
    <svg
      viewBox="0 0 114 232"
      aria-hidden="true"
      className="h-[232px] w-[114px] shrink-0 max-sm:hidden"
    >
      <title>Vertical well with casing shoe and bit</title>
      <defs>
        <pattern
          id="formation"
          patternUnits="userSpaceOnUse"
          width="6"
          height="6"
        >
          <path d="M0 6 6 0" stroke="#cbd5e1" strokeWidth=".9" />
        </pattern>
      </defs>
      <path d="M4 20H80V210H4Z" fill="url(#formation)" />
      <path
        d="M20 20H64V90L60 99L63 112L59 127L61 141L60 150L64 172L59 182L62 201Q42 212 22 201L25 184L20 165L24 149L21 130L24 113L20 97Z"
        fill="#ecfdf5"
        stroke="#94a3b8"
        strokeWidth="1.5"
      />
      <path d="M4 20H80M20 20V92M64 20V92" stroke="#475569" strokeWidth="3" />
      <path d="M20 83 11 93H22V83M64 83 73 93H62V83" fill="#475569" />
      <path
        d="M28 15H56M31 9H53"
        stroke="#475569"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M37 5H47V151H37Z"
        stroke="#047857"
        strokeWidth="2"
        fill="#a7f3d0"
      />
      {[37, 71, 107, 137].map((y) => (
        <rect
          key={y}
          x="35"
          y={y}
          height="6"
          width="14"
          rx="1"
          fill="#047857"
        />
      ))}
      <path d="M34 151H50V184H34Z" fill="#0f766e" />
      <path d="M35 158H49M35 176H49" stroke="#5eead4" strokeWidth="2" />
      <path
        d="M28 185H56V194L51 199L46 195L42 199L37 195L33 199L28 194Z"
        fill="#334155"
      />
      <path d="M73 92H113M64 199H113" stroke="#94a3b8" strokeDasharray="3 3" />
      <circle cx="77" cy="92" r="3" fill="#047857" />
      <circle cx="77" cy="199" r="3" fill="#047857" />
    </svg>
  );
}

export function Density({ report, mode }: { report: Report; mode: Mode }) {
  const [unit, setUnit] = useState<"ppg" | "pcf">("ppg");
  const density = unit === "ppg" ? "ecdPpg" : "ecdPcf";
  return (
    <section className={cn(card, "flex flex-col")}>
      <header className={cn(heading, "border-b py-3.5")}>
        <h2 className="font-semibold">Equivalent circulating density</h2>
        <fieldset
          className="flex items-center rounded-md bg-zinc-100 p-0.5"
          aria-label="Density units"
        >
          {(["ppg", "pcf"] as const).map((u) => (
            <Button
              key={u}
              variant="ghost"
              size="xs"
              className="h-6 rounded px-2 text-muted-foreground aria-pressed:bg-background aria-pressed:text-emerald-900 aria-pressed:shadow-xs"
              aria-pressed={u === unit}
              onClick={() => setUnit(u)}
            >
              {u}
            </Button>
          ))}
        </fieldset>
      </header>
      <div className="flex grow items-center gap-2 px-5 py-3">
        <WellProfile />
        <div className="min-w-0 grow divide-y">
          {(["shoe", "td"] as const).map((key) => {
            const depth = report.ecd[key];
            const normal = depth?.[mode];
            const corrected = report.correctedEcd[key]?.[mode];
            return (
              <div key={key} className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">
                    {key === "shoe" ? "Casing shoe" : "Total depth"}
                  </h3>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {display(depth?.depthFt)} ft
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-1 tabular-nums">
                  {(
                    [
                      ["Annular loss", normal?.annularLossPsi, "psi"],
                      ["ECD", normal?.[density], unit],
                      ["Corrected", corrected?.[density], unit],
                    ] as const
                  ).map(([label, value, suffix]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd
                        className={cn(
                          "mt-1 text-sm font-semibold xl:text-base",
                          label === "Corrected" && "text-emerald-800",
                        )}
                      >
                        {display(value, suffix === "psi" ? 2 : 4)}{" "}
                        <span className="text-[11px] font-normal text-muted-foreground">
                          {suffix}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
