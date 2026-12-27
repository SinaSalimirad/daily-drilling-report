import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { wellsKey } from "@/hooks/use-wells";
import { api } from "@/lib/api";
import type { Well } from "@/types/well.type";
import type { WellChange } from "../_types/well";

class MissingWellError extends Error {}

async function changeWell(change: WellChange): Promise<Well> {
  if (change.action === "delete") {
    const { error, status } = await api.wells({ id: change.well.id }).delete();
    if (status === 404)
      throw new MissingWellError("This well no longer exists.");
    if (status === 409)
      throw new Error("This well has related records and cannot be deleted.");
    if (error) throw new Error("Please try again.");
    return change.well;
  }

  const { data, error, status } =
    change.action === "update"
      ? await api.wells({ id: change.id }).patch(change.input)
      : await api.wells.post(change.input);
  if (status === 404) throw new MissingWellError("This well no longer exists.");
  if (error) throw new Error("Please try again.");
  return data;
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
