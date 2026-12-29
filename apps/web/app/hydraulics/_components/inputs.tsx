import {
  createMudPropertySchema,
  hydraulicsSettingsSchema,
  operatingSchema,
} from "@daily-drilling-report/validations";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { numeric } from "@/app/wellbore/_lib/model";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { defaults, type Inputs } from "../_lib/preview";

const groups = [
  [
    "Operating conditions",
    [
      ["flow", "Flow rate", "gpm"],
      ["pressure", "Standpipe pressure", "psi"],
      ["weight", "Mud weight", "ppg"],
      ["rop", "Rate of penetration", "ft/hr"],
    ],
  ],
  [
    "Equipment losses",
    [
      ["motor", "Motor", "psi"],
      ["tools", "Downhole tools", "psi"],
      ["surface", "Surface equipment", "psi"],
    ],
  ],
  [
    "Cuttings",
    [
      ["diameter", "Diameter", "in"],
      ["thickness", "Thickness", "in"],
      ["gravity", "Specific gravity", "SG"],
    ],
  ],
] as const;

const settings = hydraulicsSettingsSchema.shape;
const measurements = {
  rop: settings.rop_ft_hr,
  motor: settings.motor_loss_psi,
  tools: settings.downhole_tools_loss_psi,
  surface: settings.surface_equipment_loss_psi,
  weight: createMudPropertySchema.shape.mud_weight,
  diameter: settings.cutting_diameter_in,
  thickness: settings.cutting_thickness_in,
  gravity: settings.cutting_specific_gravity,
};

function validate(key: keyof Inputs, value: string) {
  if (!value.trim()) return "Required";
  const number = Number(value);
  const allowZero = ["motor", "tools", "surface", "rop"].includes(key);
  if (!allowZero && number <= 0) return "Enter a positive value";
  if (number < 0) return "Enter zero or more";
  if (!Number.isFinite(numeric(value))) return "Enter a decimal number";
  if (key === "flow") return null;
  if (key === "pressure")
    return operatingSchema.shape.pressure.safeParse(value).success
      ? null
      : "Invalid pressure";
  const result = measurements[key].safeParse(number);
  if (result.success) return null;
  const issue = result.error.issues[0];
  return issue.code === "too_big"
    ? `Enter less than ${issue.maximum}`
    : "Use up to 4 decimal places";
}

export function EditInputs({
  inputs,
  apply,
}: {
  inputs: Inputs;
  apply: (inputs: Inputs) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Record<keyof Inputs, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const read = (key: keyof Inputs) => draft[key] ?? String(inputs[key]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft({});
          setSubmitted(false);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <SlidersHorizontal />
        Edit inputs
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Hydraulics inputs</DialogTitle>
          <DialogDescription>
            Changes only affect this preview and reset on refresh.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            const next = { ...inputs };
            for (const [, fields] of groups) {
              for (const [key] of fields) {
                if (validate(key, read(key))) return;
                next[key] = Number(read(key));
              }
            }
            apply(next);
            setOpen(false);
          }}
        >
          {groups.map(([label, fields]) => (
            <fieldset key={label} className="min-w-0">
              <legend className="mb-2 font-semibold">{label}</legend>
              <div
                className={
                  fields.length === 4
                    ? "grid grid-cols-2 gap-3"
                    : "grid gap-3 sm:grid-cols-3"
                }
              >
                {fields.map(([key, name, unit]) => {
                  const value = read(key);
                  const error =
                    (submitted || value.trim()) && validate(key, value);
                  return (
                    <div key={key} className="space-y-1">
                      <label
                        htmlFor={key}
                        className="block text-xs font-medium"
                      >
                        {name} <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Input
                          id={key}
                          className="pr-11 tabular-nums"
                          required
                          aria-invalid={!!error}
                          aria-describedby={`${key}-info`}
                          inputMode="decimal"
                          value={value}
                          onChange={(event) =>
                            setDraft({ ...draft, [key]: event.target.value })
                          }
                        />
                        <span
                          id={`${key}-info`}
                          className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground"
                        >
                          {unit}
                        </span>
                      </div>
                      {error && (
                        <p role="alert" className="text-xs text-destructive">
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <DialogFooter>
            <Button
              type="button"
              className="sm:mr-auto"
              variant="ghost"
              onClick={() =>
                setDraft(
                  Object.fromEntries(
                    Object.entries(defaults).map(([key, v]) => [
                      key,
                      String(v),
                    ]),
                  ),
                )
              }
            >
              <RotateCcw />
              Reset sample
            </Button>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit">Apply changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
