"use client";

import {
  createWellSchema,
  updateWellSchema,
} from "@daily-drilling-report/validations";
import { useForm } from "@tanstack/react-form";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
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
import { useWellMutation } from "../_hooks/use-well-mutation";
import type { WellDialogProps } from "../_types/well";

export function WellDialog({ well }: WellDialogProps) {
  const schema = well ? updateWellSchema : createWellSchema;
  const [open, setOpen] = useState(false);
  const save = useWellMutation();
  const form = useForm({
    defaultValues: { name: well?.name ?? "" },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      const input = schema.parse(value);
      save.mutate(
        well
          ? { action: "update", id: well.id, input }
          : { action: "create", input },
        { onSuccess: () => setOpen(false) },
      );
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        if (next) {
          form.reset({ name: well?.name ?? "" });
          save.reset();
        }
        setOpen(next);
      }}
    >
      {well ? (
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${well.name}`}
              title="Edit well"
            />
          }
        >
          <Pencil />
        </DialogTrigger>
      ) : (
        <DialogTrigger
          render={
            <Button className="rounded-md bg-[#1b6348] hover:bg-emerald-900" />
          }
        >
          <Plus /> New well
        </DialogTrigger>
      )}
      <DialogContent showCloseButton={!save.isPending}>
        <DialogHeader>
          <DialogTitle>{well ? "Edit well" : "New well"}</DialogTitle>
          <DialogDescription>
            {well
              ? "Update the well name in your reports."
              : "Enter a name to add this well to your reports."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.Field name="name">
            {(field) => {
              const invalid = !field.state.meta.isValid;
              return (
                <div className="grid gap-2">
                  <label htmlFor="well-name" className="font-medium">
                    Well name
                  </label>
                  <Input
                    id="well-name"
                    name={field.name}
                    placeholder="e.g. North Ridge 12"
                    required
                    maxLength={128}
                    disabled={save.isPending}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={invalid}
                    aria-describedby={invalid ? "well-error" : undefined}
                  />
                  {invalid && (
                    <p
                      id="well-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      Enter a well name between 1 and 128 characters.
                    </p>
                  )}
                </div>
              );
            }}
          </form.Field>
          {save.isError && (
            <p role="alert" className="text-destructive">
              {save.error.message}
            </p>
          )}
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={save.isPending}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              className="bg-[#1b6348] hover:bg-emerald-900"
              disabled={save.isPending}
            >
              {well
                ? save.isPending
                  ? "Saving…"
                  : "Save changes"
                : save.isPending
                  ? "Creating…"
                  : "Create well"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
