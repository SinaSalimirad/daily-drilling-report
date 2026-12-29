"use client";

import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "@/components/ui/toast";
import type { QueryProviderProps } from "@/types/query-provider.type";

export function QueryProvider({ children }: QueryProviderProps) {
  const [client] = useState(() => {
    const client = new QueryClient({
      queryCache: new QueryCache({
        onError: (_, query) => {
          const title = query.meta?.errorTitle;
          if (typeof title === "string") toast.add({ type: "error", title });
        },
      }),
    });
    for (const key of ["equipment-draft", "wellbore-draft", "record-draft"])
      client.setQueryDefaults([key], { gcTime: Infinity });
    return client;
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
