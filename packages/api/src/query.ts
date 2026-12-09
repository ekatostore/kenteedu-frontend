import { MutationCache, QueryCache, QueryClient, isServer } from "@tanstack/react-query";

import { ApiError } from "./errors";

const SESSION_ENDED_CODES: ReadonlySet<string> = new Set([
  "not_authenticated",
  "session_ended",
  "authentication_failed",
]);

export function isSessionEnded(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403) &&
    SESSION_ENDED_CODES.has(error.code)
  );
}

export interface QueryClientOptions {
  onSessionEnded?: (error: ApiError) => void;
}

export function makeQueryClient({ onSessionEnded }: QueryClientOptions = {}): QueryClient {
  const handle = (error: unknown) => {
    if (onSessionEnded && isSessionEnded(error)) onSessionEnded(error);
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError: handle }),
    mutationCache: new MutationCache({ onError: handle }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.isClientError) return false;
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function createQueryClientGetter(options: QueryClientOptions = {}): () => QueryClient {
  let browserClient: QueryClient | undefined;
  return () => {
    if (isServer) return makeQueryClient(options);
    browserClient ??= makeQueryClient(options);
    return browserClient;
  };
}
