// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navState, router } from "./test-utils";

vi.mock("next/navigation", async () => (await import("./test-utils")).navigationModule);
vi.mock("next/image", async () => (await import("./test-utils")).imageModule);

import SearchBar from "@/components/SearchBar";
import StateMessage from "@/components/StateMessage";
import NoProductFound from "@/components/NoProductFound";

beforeEach(() => {
  router.push.mockClear();
  navState.pathname = "/";
  navState.search = new URLSearchParams();
});
afterEach(cleanup);

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Search" }));
const type = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), { target: { value } });

describe("SearchBar", () => {
  it("exposes an accessible search landmark", () => {
    render(<SearchBar />);
    expect(screen.getByRole("search", { name: "Product search" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Search category" })).toBeTruthy();
  });

  it("asks for a search term instead of navigating on an empty submit", () => {
    render(<SearchBar />);
    submit();
    expect(screen.getByRole("status").textContent).toBe("Type a product name to search.");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("asks for a category when none is selected (previously failed silently)", () => {
    render(<SearchBar />);
    type("router");
    submit();
    expect(screen.getByRole("status").textContent).toBe("Choose a category to search in.");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("defaults the category to the shop being browsed and keeps the /shops/{shop}?q= contract", () => {
    navState.pathname = "/shops/gadgets";
    const close = vi.fn();
    render(<SearchBar setIsSearchOpen={close} />);
    type("  wifi router ");
    submit();
    expect(router.push).toHaveBeenCalledWith("/shops/gadgets?q=wifi%20router");
    expect(close).toHaveBeenCalledWith(false);
  });

  it("prefills the term from the q query parameter", () => {
    navState.search = new URLSearchParams("q=lipstick");
    render(<SearchBar />);
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("lipstick");
  });

  it("ignores unknown shop paths when choosing a default category", () => {
    navState.pathname = "/shops/not-a-shop";
    render(<SearchBar />);
    type("x");
    submit();
    expect(screen.getByRole("status").textContent).toBe("Choose a category to search in.");
  });
});

describe("StateMessage / NoProductFound", () => {
  it("renders an empty state as a status region with an optional action", () => {
    render(<StateMessage title="Nothing here" description="Try again" action={{ label: "Go home", href: "/" }} />);
    const region = screen.getByTestId("state-empty");
    expect(region.getAttribute("role")).toBe("status");
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go home" }).getAttribute("href")).toBe("/");
  });

  it("renders an error state as an alert", () => {
    render(<StateMessage variant="error" title="We couldn't load products" />);
    expect(screen.getByTestId("state-error").getAttribute("role")).toBe("alert");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("NoProductFound offers a reset link to clear filters", () => {
    render(<NoProductFound resetHref="/shops/books" />);
    const region = screen.getByTestId("state-empty");
    expect(region.querySelector('a[href="/shops/books"]')).not.toBeNull();
  });
});
