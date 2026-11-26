import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CustomerUser } from "@/types/auth";

export type AuthStatus =
  | "idle"
  | "checking"
  | "authenticated"
  | "unauthenticated"
  | "suspended";

export interface AuthState {
  user: CustomerUser | null;
  status: AuthStatus;
  suspendedMessage: string | null;
}

const initialState: AuthState = {
  user: null,
  status: "idle",
  suspendedMessage: null,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthChecking(state) {
      if (!state.user) {
        state.status = "checking";
      }
    },
    setAuthenticatedUser(state, action: PayloadAction<CustomerUser>) {
      state.user = action.payload;
      state.status = "authenticated";
      state.suspendedMessage = null;
    },
    setUnauthenticated(state) {
      state.user = null;
      state.status = "unauthenticated";
      state.suspendedMessage = null;
    },
    setAccountSuspended(state, action: PayloadAction<string | null>) {
      state.user = null;
      state.status = "suspended";
      state.suspendedMessage = action.payload;
    },
  },
});

export const {
  setAuthChecking,
  setAuthenticatedUser,
  setUnauthenticated,
  setAccountSuspended,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
