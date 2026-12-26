"use client";

import { createWellSchema } from "@daily-drilling-report/validations";
import { useForm } from "@tanstack/react-form";
import { Plus } from "lucide-react";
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
import { useCreateWell } from "./well-queries";

export function NewWellDialog() {
  const [open, setOpen] = useState(false);
  const create = useCreateWell();
  const form = useForm({
    defaultValues: { name: "" },
    validators: { onSubmit: createWellSchema },
    onSubmit: async ({ value }) => {
      await create
        .mutateAsync(createWellSchema.parse(value), {
          onSuccess: () => setOpen(false),
        })
        .catch(() => {
          // The mutation error is displayed inline.
        });
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (create.isPending) return;
        if (next) {
          form.reset();
          create.reset();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button className="rounded-md bg-[#1b6348] hover:bg-emerald-900" />
        }
      >
        <Plus /> New well
      </DialogTrigger>
      <DialogContent showCloseButton={!create.isPending}>
        <DialogHeader>
          <DialogTitle>New well</DialogTitle>
          <DialogDescription>
            Enter a name to add this well to your reports.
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
                    disabled={create.isPending}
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
          {create.isError && (
            <p role="alert" className="text-destructive">
              {create.error.message}
            </p>
          )}
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={create.isPending}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              className="bg-[#1b6348] hover:bg-emerald-900"
              disabled={create.isPending}
            >
              {create.isPending ? "Creating…" : "Create well"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
