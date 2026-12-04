import { MutationCache, QueryCache, QueryClient, isServer } from "@tanstack/react-query";

import { ApiError } from "./errors";

/** What the API answers when nobody is signed in, or the session has ended. */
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
  /** Called when any query or mutation finds the session has ended (e.g. send to sign-in). */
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
        // Avoid refetching immediately after hydration on the client.
        staleTime: 60_000,
        // Retrying a 4xx never helps; retry network and server errors twice.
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

/**
 * One client per request on the server, one shared client in the browser
 * (TanStack Query's recommended pattern for the App Router).
 */
export function createQueryClientGetter(options: QueryClientOptions = {}): () => QueryClient {
  let browserClient: QueryClient | undefined;
  return () => {
    if (isServer) return makeQueryClient(options);
    browserClient ??= makeQueryClient(options);
    return browserClient;
  };
}
