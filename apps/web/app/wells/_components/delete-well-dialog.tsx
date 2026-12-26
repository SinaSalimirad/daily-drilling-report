"use client";

import { Trash2 } from "lucide-react";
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
import { useWellMutation } from "../_hooks/use-well-mutation";
import type { DeleteWellDialogProps } from "../_types/well";

export function DeleteWellDialog({ well }: DeleteWellDialogProps) {
  const [open, setOpen] = useState(false);
  const remove = useWellMutation();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (remove.isPending) return;
        if (next) remove.reset();
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            title="Delete well"
            aria-label={`Delete ${well.name}`}
          />
        }
      >
        <Trash2 />
      </DialogTrigger>
      <DialogContent showCloseButton={!remove.isPending}>
        <DialogHeader>
          <DialogTitle>Delete well?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            Permanently delete <strong>{well.name}</strong>? This action cannot
            be undone.
          </DialogDescription>
        </DialogHeader>
        {remove.isError && (
          <p role="alert" className="text-destructive">
            {remove.error.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={remove.isPending} />}
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(
                { action: "delete", well },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {remove.isPending ? "Deleting…" : "Delete well"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
