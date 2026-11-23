"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { registerAuthCallbacks } from "@/lib/api/client";
import { createQueryClient } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());

  useEffect(() => {
    return registerAuthCallbacks({
      onSessionRefreshed: (user) => {
        queryClient.setQueryData(queryKeys.auth.me(), user);
      },
      onSessionExpired: () => {
        queryClient.setQueryData(queryKeys.auth.me(), null);
        queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      },
    });
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      ) : null}
    </QueryClientProvider>
  );
}
