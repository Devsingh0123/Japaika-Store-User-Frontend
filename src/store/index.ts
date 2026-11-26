import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "@/store/slices/auth.slice";
import { cartReducer } from "@/store/slices/cart.slice";
import { uiReducer } from "@/store/slices/ui.slice";
import { wishlistReducer } from "@/store/slices/wishlist.slice";

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      cart: cartReducer,
      wishlist: wishlistReducer,
      ui: uiReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
