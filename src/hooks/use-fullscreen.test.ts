import { afterEach, describe, expect, it, vi } from "vitest";
import { isFullscreenActive } from "./use-fullscreen";

afterEach(() => vi.unstubAllGlobals());

describe("Fullscreen detection", () => {
  it("returns false when neither DOM fullscreen nor display-mode fullscreen is active", () => {
    vi.stubGlobal("document", { fullscreenElement: null, webkitFullscreenElement: null });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    expect(isFullscreenActive()).toBe(false);
  });

  it("detects DOM fullscreenElement and webkitFullscreenElement", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("document", { fullscreenElement: {}, webkitFullscreenElement: null });
    expect(isFullscreenActive()).toBe(true);

    vi.stubGlobal("document", { fullscreenElement: null, webkitFullscreenElement: {} });
    expect(isFullscreenActive()).toBe(true);
  });

  it("detects browser F11 display-mode fullscreen", () => {
    vi.stubGlobal("document", { fullscreenElement: null, webkitFullscreenElement: null });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    expect(isFullscreenActive()).toBe(true);
  });
});
