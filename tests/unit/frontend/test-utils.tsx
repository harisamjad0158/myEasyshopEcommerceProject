import { render, RenderOptions } from "@testing-library/react";
import { ReactElement } from "react";
import { Provider } from "react-redux";
import { vi } from "vitest";
import { makeStore } from "@/lib/store";

export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

export const navState = {
  pathname: "/",
  search: new URLSearchParams(),
};

/** Module replacements used via top-level vi.mock(...) in each test file. */
export const navigationModule = {
  useRouter: () => router,
  usePathname: () => navState.pathname,
  useSearchParams: () => navState.search,
  redirect: vi.fn(),
  notFound: vi.fn(),
};

const NEXT_ONLY_PROPS = ["fill", "priority", "sizes", "placeholder", "blurDataURL", "quality"];
const MockImage = (props: Record<string, unknown>) => {
  const imgProps = Object.fromEntries(
    Object.entries(props).filter(([key]) => !NEXT_ONLY_PROPS.includes(key))
  );
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...imgProps} />;
};
export const imageModule = { default: MockImage };

export const renderWithStore = (ui: ReactElement, options?: RenderOptions) => {
  const store = makeStore();
  return { store, ...render(<Provider store={store}>{ui}</Provider>, options) };
};

export const sampleProduct = {
  _id: "6b284f6230dc247e8676e40e",
  title: "Demo Electronic Accessory 1",
  description: "Synthetic product",
  price: 49.99,
  oldPrice: 59.99,
  categories: ["gadgets"],
  image: ["/gadgetsImages/300mbpsWiFiRouter.png"],
  rating: 3.8,
  amount: 30,
  shop_category: "gadgets",
  unit_of_measure: "piece",
} as unknown as AllProduct;
