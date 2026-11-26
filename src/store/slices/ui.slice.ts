import { createSlice } from "@reduxjs/toolkit";

export interface UiState {
  mobileNavOpen: boolean;
  searchPanelOpen: boolean;
}

const initialState: UiState = {
  mobileNavOpen: false,
  searchPanelOpen: false,
};

/**
 * Coordinates mutually exclusive storefront shell overlays (mobile navigation drawer
 * and expandable header search panel) so drawers/panels never overlap awkwardly.
 */
export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openMobileNav(state) {
      state.mobileNavOpen = true;
      state.searchPanelOpen = false;
    },
    closeMobileNav(state) {
      state.mobileNavOpen = false;
    },
    closeSearchPanel(state) {
      state.searchPanelOpen = false;
    },
    toggleSearchPanel(state) {
      const next = !state.searchPanelOpen;
      state.searchPanelOpen = next;
      if (next) {
        state.mobileNavOpen = false;
      }
    },
    closeAllShellOverlays(state) {
      state.mobileNavOpen = false;
      state.searchPanelOpen = false;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      (action) =>
        action.type === "cart/openCartDrawer" ||
        action.type === "cart/toggleCartDrawer",
      (state) => {
        state.mobileNavOpen = false;
        state.searchPanelOpen = false;
      }
    );
  },
});

export const {
  openMobileNav,
  closeMobileNav,
  closeSearchPanel,
  toggleSearchPanel,
  closeAllShellOverlays,
} = uiSlice.actions;

export const uiReducer = uiSlice.reducer;
