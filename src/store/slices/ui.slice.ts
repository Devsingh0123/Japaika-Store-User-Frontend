import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface UiState {
  mobileMenuOpen: boolean;
  searchOpen: boolean;
}

const initialState: UiState = {
  mobileMenuOpen: false,
  searchOpen: false,
};

/**
 * Synchronous client-only storefront UI shell state.
 * Server data (auth session, categories, products, cart items) belongs in TanStack Query—never here.
 */
const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setMobileMenuOpen(state, action: PayloadAction<boolean>) {
      state.mobileMenuOpen = action.payload;
      if (action.payload) {
        state.searchOpen = false;
      }
    },
    openMobileMenu(state) {
      state.mobileMenuOpen = true;
      state.searchOpen = false;
    },
    closeMobileMenu(state) {
      state.mobileMenuOpen = false;
    },
    toggleSearch(state) {
      state.searchOpen = !state.searchOpen;
      if (state.searchOpen) {
        state.mobileMenuOpen = false;
      }
    },
    closeSearch(state) {
      state.searchOpen = false;
    },
    closeAllOverlays(state) {
      state.mobileMenuOpen = false;
      state.searchOpen = false;
    },
  },
});

export const {
  setMobileMenuOpen,
  openMobileMenu,
  closeMobileMenu,
  toggleSearch,
  closeSearch,
  closeAllOverlays,
} = uiSlice.actions;

export const uiReducer = uiSlice.reducer;
