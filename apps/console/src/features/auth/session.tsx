"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, type ReactNode } from "react";

import { fetchMe, type Staff } from "./api";

export const meQueryKey = ["console", "me"] as const;

export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => fetchMe(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useSetMe() {
  const client = useQueryClient();
  return (staff: Staff) => client.setQueryData(meQueryKey, staff);
}

interface Session {
  staff: Staff;
  can: (permission: string) => boolean;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ staff, children }: { staff: Staff; children: ReactNode }) {
  const permissions = new Set(staff.permissions);
  return (
    <SessionContext value={{ staff, can: (permission) => permissions.has(permission) }}>
      {children}
    </SessionContext>
  );
}

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession() must be used inside <SessionProvider>.");
  return session;
}
