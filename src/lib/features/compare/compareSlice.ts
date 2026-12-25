import { COMPARE_LIMIT, compareFamily } from "@/lib/electronics";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

/** Minimal snapshot needed for the compare bar; full data is fetched on /compare. */
export type CompareItem = {
  _id: string;
  title: string;
  image?: string;
  family: string;
};

export type CompareState = {
  items: CompareItem[];
  /** Last rejected add, shown to the user (limit or incompatible type). */
  notice: string | null;
};

const STORAGE_KEY = "compareItems";

const isCompareItem = (value: unknown): value is CompareItem =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as CompareItem)._id === "string" &&
  typeof (value as CompareItem).title === "string" &&
  typeof (value as CompareItem).family === "string";

function load(): CompareItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isCompareItem).slice(0, COMPARE_LIMIT) : [];
  } catch {
    return [];
  }
}

function save(items: CompareItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full or disabled: compare still works for this page view.
  }
}

export const toCompareItem = (product: {
  _id: string;
  title: string;
  image?: string[];
  productType?: string;
}): CompareItem => ({
  _id: product._id,
  title: product.title,
  image: Array.isArray(product.image) ? product.image[0] : undefined,
  family: compareFamily(product.productType),
});

export const initialCompareState = (): CompareState => ({ items: load(), notice: null });

const compareSlice = createSlice({
  name: "compare",
  initialState: initialCompareState,
  reducers: {
    toggleCompare(state, action: PayloadAction<CompareItem>) {
      const item = action.payload;
      const index = state.items.findIndex((i) => i._id === item._id);
      if (index !== -1) {
        state.items.splice(index, 1);
        state.notice = null;
      } else if (state.items.length > 0 && state.items[0].family !== item.family) {
        state.notice = "Only similar products can be compared. Clear the list to compare a different type.";
        return;
      } else if (state.items.length >= COMPARE_LIMIT) {
        state.notice = `You can compare up to ${COMPARE_LIMIT} products.`;
        return;
      } else {
        state.items.push(item);
        state.notice = null;
      }
      save(state.items);
    },
    removeFromCompare(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i._id !== action.payload);
      state.notice = null;
      save(state.items);
    },
    clearCompare(state) {
      state.items = [];
      state.notice = null;
      save(state.items);
    },
    dismissCompareNotice(state) {
      state.notice = null;
    },
  },
});

export const { toggleCompare, removeFromCompare, clearCompare, dismissCompareNotice } =
  compareSlice.actions;
export default compareSlice.reducer;
