"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, type ReactNode } from "react";

import { isOfflineError } from "@/features/offline/network";
import { recall, remember, setOwner } from "@/features/offline/store";

import { access, can, type Access, type Action } from "./access";
import { fetchMe } from "./api";
import type { Account } from "./schemas";

export const meQueryKey = ["school", "me"] as const;

/**
 * Who's signed in on this device. Offline (P1) the last answer kept on this phone is used,
 * so a teacher can still take a register; the API checks the session when it's sent.
 */
async function meOrKept(signal?: AbortSignal): Promise<Account> {
  try {
    const account = await fetchMe(signal);
    setOwner(account.id);
    void remember("me", account);
    return account;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const kept = await recall<Account>("me");
    if (!kept) throw error;
    setOwner(kept.value.id); // opening the app offline counts as using it (the 7 days)
    return kept.value;
  }
}

/** The signed-in person (one request, shared by every component). */
export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => meOrKept(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useSetMe() {
  const client = useQueryClient();
  return (account: Account) => client.setQueryData(meQueryKey, account);
}

interface Session {
  account: Account;
  can: (module: string, action?: Action) => boolean;
  access: (module: string, action?: Action) => Access;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ account, children }: { account: Account; children: ReactNode }) {
  return (
    <SessionContext
      value={{
        account,
        can: (module, action) => can(account, module, action),
        access: (module, action) => access(account, module, action),
      }}
    >
      {children}
    </SessionContext>
  );
}

/** Only inside the signed-in part of the app. */
export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession() must be used inside <SessionProvider>.");
  return session;
}
