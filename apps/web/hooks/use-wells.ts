import { useQuery } from "@tanstack/react-query";
import type { Well } from "@/types/well.type";

export const wellsKey = ["wells"] as const;

export function useWells() {
  return useQuery({
    queryKey: wellsKey,
    meta: { errorTitle: "Could not load wells. Please try again." },
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ signal }): Promise<Well[]> => {
      const response = await fetch("/api/wells", { signal });
      if (!response.ok) throw new Error("Could not load wells.");
      return response.json();
    },
  });
}
