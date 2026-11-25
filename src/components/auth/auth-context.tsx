"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentCustomer,
  logout as apiLogout,
  logoutAll as apiLogoutAll,
} from "@/lib/api/auth";
import { isApiClientError } from "@/lib/api/client";
import { AUTH_SESSION_HINT_KEY } from "@/lib/auth-helpers";
import type { CustomerUser } from "@/types/auth";

export type AuthStatus =
  | "idle"
  | "checking"
  | "authenticated"
  | "unauthenticated"
  | "suspended";

interface AuthState {
  user: CustomerUser | null;
  status: AuthStatus;
  suspendedMessage: string | null;
}

export interface AuthContextValue extends AuthState {
  setAuthenticatedUser: (user: CustomerUser) => void;
  restoreSession: (options?: { force?: boolean }) => Promise<CustomerUser | null>;
  signOut: () => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSessionHint(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(AUTH_SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSessionHint(active: boolean): void {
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
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: "idle",
    suspendedMessage: null,
  });
  const restorePromiseRef = useRef<Promise<CustomerUser | null> | null>(null);

  const setAuthenticatedUser = useCallback((user: CustomerUser) => {
    writeSessionHint(true);
    setState({
      user,
      status: "authenticated",
      suspendedMessage: null,
    });
  }, []);

  const clearLocalSession = useCallback(() => {
    writeSessionHint(false);
    setState({
      user: null,
      status: "unauthenticated",
      suspendedMessage: null,
    });
  }, []);

  const restoreSession = useCallback(
    async (options?: { force?: boolean }): Promise<CustomerUser | null> => {
      if (!options?.force && !readSessionHint()) {
        setState((prev) =>
          prev.status === "unauthenticated" &&
          prev.user === null &&
          prev.suspendedMessage === null
            ? prev
            : {
                user: null,
                status: "unauthenticated",
                suspendedMessage: null,
              }
        );
        return null;
      }

      if (restorePromiseRef.current) {
        return restorePromiseRef.current;
      }

      setState((prev) => ({
        ...prev,
        status: prev.user ? prev.status : "checking",
      }));

      const promise = (async () => {
        try {
          const fetchedUser = await getCurrentCustomer();
          writeSessionHint(true);
          setState({
            user: fetchedUser,
            status: "authenticated",
            suspendedMessage: null,
          });
          return fetchedUser;
        } catch (error) {
          writeSessionHint(false);
          if (
            isApiClientError(error) &&
            error.status === 403 &&
            error.code === "ACCOUNT_SUSPENDED"
          ) {
            setState({
              user: null,
              status: "suspended",
              suspendedMessage: error.message,
            });
            return null;
          }

          setState({
            user: null,
            status: "unauthenticated",
            suspendedMessage: null,
          });
          return null;
        }
      })().finally(() => {
        if (restorePromiseRef.current === promise) {
          restorePromiseRef.current = null;
        }
      });

      restorePromiseRef.current = promise;
      return promise;
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const signOutAll = useCallback(async () => {
    await apiLogoutAll();
    clearLocalSession();
  }, [clearLocalSession]);

  useEffect(() => {
    let cancelled = false;

    async function hydrateOnMount() {
      if (!readSessionHint()) {
        await Promise.resolve();
        if (!cancelled) {
          setState((prev) =>
            prev.status === "idle"
              ? { user: null, status: "unauthenticated", suspendedMessage: null }
              : prev
          );
        }
        return;
      }

      await restoreSession({ force: true });
    }

    void hydrateOnMount();

    function handleStorage(event: StorageEvent) {
      if (event.key !== AUTH_SESSION_HINT_KEY) {
        return;
      }
      if (event.newValue === "1") {
        void restoreSession({ force: true });
      } else {
        setState({
          user: null,
          status: "unauthenticated",
          suspendedMessage: null,
        });
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", handleStorage);
    };
  }, [restoreSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      setAuthenticatedUser,
      restoreSession,
      signOut,
      signOutAll,
    }),
    [state, setAuthenticatedUser, restoreSession, signOut, signOutAll]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
