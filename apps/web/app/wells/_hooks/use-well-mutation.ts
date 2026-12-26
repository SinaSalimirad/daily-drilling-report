import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { wellsKey } from "@/hooks/use-wells";
import type { Well } from "@/types/well.type";
import type { WellChange } from "../_types/well";

class MissingWellError extends Error {}

async function changeWell(change: WellChange): Promise<Well> {
  const deleting = change.action === "delete";
  const id = deleting
    ? change.well.id
    : change.action === "update"
      ? change.id
      : null;
  const response = await fetch(
    id ? `/api/wells/${id}` : "/api/wells",
    deleting
      ? { method: "DELETE" }
      : {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change.input),
        },
  );
  if (response.status === 404)
    throw new MissingWellError("This well no longer exists.");
  if (response.status === 409 && deleting)
    throw new Error("This well has related records and cannot be deleted.");
  if (!response.ok) throw new Error("Please try again.");
  return deleting ? change.well : response.json();
}

export function useWellMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: changeWell,
    onSuccess: (well, { action }) => {
      client.setQueryData<Well[]>(wellsKey, (rows) => {
        if (!rows) return;
        if (action === "update")
          return rows.map((row) => (row.id === well.id ? well : row));
        const others = rows.filter((row) => row.id !== well.id);
        return action === "delete" ? others : [well, ...others];
      });
      toast.add({
        type: "success",
        title: {
          create: "Well created",
          update: "Well updated",
          delete: "Well deleted",
        }[action],
        description: well.name,
      });
      void client.invalidateQueries({ queryKey: wellsKey });
    },
    onError: (error, { action }) => {
      toast.add({
        type: "error",
        title: `Could not ${action} well`,
        description: error.message,
      });
      if (error instanceof MissingWellError)
        void client.invalidateQueries({ queryKey: wellsKey });
    },
  });
}
