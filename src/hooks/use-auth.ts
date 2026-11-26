"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/auth.api";
import { isApiClientError } from "@/lib/api/axios";
import { AUTH_SESSION_HINT_KEY } from "@/lib/auth-helpers";
import { queryKeys } from "@/lib/query/query-keys";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setAccountSuspended,
  setAuthChecking,
  setAuthenticatedUser as setAuthenticatedUserAction,
  setUnauthenticated,
} from "@/store/slices/auth.slice";
import type {
  CustomerUser,
  RequestOtpPayload,
  VerifyOtpPayload,
} from "@/types/auth";

export function readAuthSessionHint(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(AUTH_SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeAuthSessionHint(active: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (active) {
      window.localStorage.setItem(AUTH_SESSION_HINT_KEY, "1");
    } else {
      window.localStorage.removeItem(AUTH_SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
}

/**
 * Lean session hook reading Redux `authSlice` (single client source of truth)
 * and delegating in-flight `/auth/me` deduplication to TanStack Query's `fetchQuery`.
 */
export function useAuthSession() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { user, status, suspendedMessage } = useAppSelector(
    (state) => state.auth
  );

  const setAuthenticatedUser = useCallback(
    (nextUser: CustomerUser) => {
      writeAuthSessionHint(true);
      dispatch(setAuthenticatedUserAction(nextUser));
    },
    [dispatch]
  );

  const clearLocalSession = useCallback(() => {
    writeAuthSessionHint(false);
    queryClient.removeQueries({ queryKey: queryKeys.auth.all });
    dispatch(setUnauthenticated());
  }, [dispatch, queryClient]);

  const restoreSession = useCallback(
    async (options?: { force?: boolean }): Promise<CustomerUser | null> => {
      if (!options?.force && !readAuthSessionHint()) {
        dispatch(setUnauthenticated());
        return null;
      }

      dispatch(setAuthChecking());

      try {
        const fetchedUser = await queryClient.fetchQuery({
          queryKey: queryKeys.auth.me(),
          queryFn: ({ signal }) => authApi.getCurrentCustomer(signal),
          staleTime: 0,
        });
        writeAuthSessionHint(true);
        dispatch(setAuthenticatedUserAction(fetchedUser));
        return fetchedUser;
      } catch (error) {
        writeAuthSessionHint(false);
        queryClient.removeQueries({ queryKey: queryKeys.auth.all });

        if (
          isApiClientError(error) &&
          error.status === 403 &&
          error.code === "ACCOUNT_SUSPENDED"
        ) {
          dispatch(setAccountSuspended(error.message));
          return null;
        }

        dispatch(setUnauthenticated());
        return null;
      }
    },
    [dispatch, queryClient]
  );

  return {
    user,
    status,
    suspendedMessage,
    setAuthenticatedUser,
    clearLocalSession,
    restoreSession,
  };
}

export function useRequestOtpMutation() {
  return useMutation({
    mutationFn: (payload: RequestOtpPayload) => authApi.requestOtp(payload),
  });
}

export function useVerifyOtpMutation() {
  const { setAuthenticatedUser } = useAuthSession();

  return useMutation({
    mutationFn: (payload: VerifyOtpPayload) => authApi.verifyOtp(payload),
    onSuccess: (result) => {
      setAuthenticatedUser(result.user);
    },
  });
}

export function useLogoutMutation() {
  const { clearLocalSession } = useAuthSession();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearLocalSession();
    },
  });
}

export function useLogoutAllMutation() {
  const { clearLocalSession } = useAuthSession();

  return useMutation({
    mutationFn: () => authApi.logoutAll(),
    onSuccess: () => {
      clearLocalSession();
    },
  });
}
