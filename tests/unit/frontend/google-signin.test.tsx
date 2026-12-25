// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { navState } from "./test-utils";

vi.mock("next/navigation", async () => (await import("./test-utils")).navigationModule);

import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

const stubStatus = (body: unknown, ok = true) =>
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navState.search = new URLSearchParams();
});

describe("Continue with Google", () => {
  it("is disabled and explains why when the server has no OAuth client", async () => {
    stubStatus({ enabled: false });
    render(<GoogleSignInButton intent="login" />);
    expect(await screen.findByText(/not configured on this server/)).toBeTruthy();
    const button = screen.getByRole("button", { name: /continue with google/i }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(screen.queryByTestId("google-signin-link")).toBeNull();
  });

  it("treats a failed status request as disabled", async () => {
    stubStatus({}, false);
    render(<GoogleSignInButton intent="login" />);
    expect(await screen.findByText(/not configured on this server/)).toBeTruthy();
  });

  it("links to the server-side start route with the intent and a safe redirect", async () => {
    stubStatus({ enabled: true });
    navState.search = new URLSearchParams({ redirect: "/checkout" });
    render(<GoogleSignInButton intent="register" />);
    const link = (await screen.findByTestId("google-signin-link")) as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/api/auth/google/start?intent=register&redirect=%2Fcheckout");
  });

  it("drops an external redirect (no open redirect)", async () => {
    stubStatus({ enabled: true });
    navState.search = new URLSearchParams({ redirect: "https://evil.example" });
    render(<GoogleSignInButton intent="login" />);
    const link = (await screen.findByTestId("google-signin-link")) as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/api/auth/google/start?intent=login");
  });

  it("shows a friendly message for a known error code only", async () => {
    stubStatus({ enabled: true });
    navState.search = new URLSearchParams({ error: "google_link_required" });
    render(<GoogleSignInButton intent="login" />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/already uses this email/);
    cleanup();
    navState.search = new URLSearchParams({ error: "<img src=x onerror=alert(1)>" });
    render(<GoogleSignInButton intent="login" />);
    await screen.findByTestId("google-signin-link");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
