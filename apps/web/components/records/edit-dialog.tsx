"use client";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function EditDialog({
  title,
  description,
  action,
  remove,
  close,
  submit,
  pending,
  error,
  children,
}: {
  title: string;
  description: string;
  action: string;
  remove?: boolean;
  close: () => void;
  submit: (data: FormData) => void;
  pending: boolean;
  error: Error | null;
  children?: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !pending) close();
      }}
    >
      <DialogContent
        showCloseButton={!pending}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!pending) submit(new FormData(event.currentTarget));
          }}
        >
          {children && (
            <fieldset
              disabled={pending}
              className="grid min-w-0 grid-cols-2 gap-4 [&_label]:grid [&_label]:gap-1.5 [&_label]:font-medium"
            >
              {children}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error.message}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={close}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={pending}
              variant={remove ? "destructive" : "default"}
              className={
                remove ? undefined : "bg-[#1b6348] hover:bg-emerald-900"
              }
            >
              {pending ? "Saving…" : action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
