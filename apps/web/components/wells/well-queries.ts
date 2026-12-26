import type { CreateWell } from "@daily-drilling-report/validations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type Well = CreateWell & {
  id: string;
  created_at: string;
  updated_at: string;
};

const wellsKey = ["wells"] as const;

export function useWells() {
  return useQuery({
    queryKey: wellsKey,
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ signal }): Promise<Well[]> => {
      const response = await fetch("/api/wells", { signal });
      if (!response.ok) throw new Error("Could not load wells.");
      return response.json();
    },
  });
}

export function useCreateWell() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateWell): Promise<Well> => {
      const response = await fetch("/api/wells", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok)
        throw new Error("Could not create the well. Please try again.");
      return response.json();
    },
    onSuccess: (well) => {
      client.setQueryData<Well[]>(
        wellsKey,
        (rows) => rows && [well, ...rows.filter((row) => row.id !== well.id)],
      );
      void client.invalidateQueries({ queryKey: wellsKey });
    },
  });
}
