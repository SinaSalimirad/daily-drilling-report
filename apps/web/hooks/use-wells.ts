import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Well } from "@/types/well.type";

export const wellsKey = ["wells"] as const;

export function useWells() {
  return useQuery({
    queryKey: wellsKey,
    meta: { errorTitle: "Could not load wells. Please try again." },
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ signal }): Promise<Well[]> => {
      const { data, error } = await api.wells.get({ fetch: { signal } });
      if (error) throw new Error("Could not load wells.");
      return data;
    },
  });
}
