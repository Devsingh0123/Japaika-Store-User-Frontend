import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const { makeStore } = await import("@/store");
const {
  setAccountSuspended,
  setAuthChecking,
  setAuthenticatedUser,
  setUnauthenticated,
} = await import("@/store/slices/auth.slice");
const {
  closeAllShellOverlays,
  closeMobileNav,
  openMobileNav,
  toggleSearchPanel,
} = await import("@/store/slices/ui.slice");

const SAMPLE_USER = {
  id: "user-1",
  email: "ananya@japaika.com",
  fullName: "Ananya Sharma",
  phone: null,
  isEmailVerified: true,
  status: "active",
  lastLoginAt: "2026-11-26T00:00:00.000Z",
  createdAt: "2026-11-20T00:00:00.000Z",
};

describe("Redux store — authSlice", () => {
  it("transitions cleanly across checking, authenticated, suspended, and unauthenticated states", () => {
    const store = makeStore();
    assert.equal(store.getState().auth.status, "idle");
    assert.equal(store.getState().auth.user, null);

    store.dispatch(setAuthChecking());
    assert.equal(store.getState().auth.status, "checking");

    store.dispatch(setAuthenticatedUser(SAMPLE_USER));
    assert.equal(store.getState().auth.status, "authenticated");
    assert.deepEqual(store.getState().auth.user, SAMPLE_USER);

    // Calling setAuthChecking while user is already present preserves authenticated status
    store.dispatch(setAuthChecking());
    assert.equal(store.getState().auth.status, "authenticated");

    store.dispatch(setAccountSuspended("Account suspended by admin."));
    assert.equal(store.getState().auth.status, "suspended");
    assert.equal(store.getState().auth.user, null);
    assert.equal(
      store.getState().auth.suspendedMessage,
      "Account suspended by admin."
    );

    store.dispatch(setUnauthenticated());
    assert.equal(store.getState().auth.status, "unauthenticated");
    assert.equal(store.getState().auth.suspendedMessage, null);
  });
});

describe("Redux store — uiSlice", () => {
  it("keeps mobile navigation drawer and header search panel mutually exclusive", () => {
    const store = makeStore();

    store.dispatch(openMobileNav());
    assert.equal(store.getState().ui.mobileNavOpen, true);
    assert.equal(store.getState().ui.searchPanelOpen, false);

    store.dispatch(toggleSearchPanel());
    assert.equal(store.getState().ui.mobileNavOpen, false);
    assert.equal(store.getState().ui.searchPanelOpen, true);

    store.dispatch(toggleSearchPanel());
    assert.equal(store.getState().ui.searchPanelOpen, false);

    store.dispatch(openMobileNav());
    store.dispatch(closeAllShellOverlays());
    assert.equal(store.getState().ui.mobileNavOpen, false);
    assert.equal(store.getState().ui.searchPanelOpen, false);

    store.dispatch(openMobileNav());
    store.dispatch(closeMobileNav());
    assert.equal(store.getState().ui.mobileNavOpen, false);
  });
});
