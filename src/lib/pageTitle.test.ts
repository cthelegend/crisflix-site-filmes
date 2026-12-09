import { afterEach, describe, expect, it, vi } from "vitest";
import { routeDefaultTitle, setPageTitle } from "./pageTitle";

afterEach(() => vi.unstubAllGlobals());

describe("Page title helpers", () => {
  it("formats route titles and restores default title", () => {
    const doc = { title: "" };
    vi.stubGlobal("document", doc);

    setPageTitle("Interestelar");
    expect(doc.title).toBe("Interestelar — FOICE & FILME");

    setPageTitle("");
    expect(doc.title).toBe("FOICE & FILME — Todas as mídias para todo povo");
  });

  it("maps known static routes cleanly", () => {
    expect(routeDefaultTitle("/")).toBe("");
    expect(routeDefaultTitle("/futebol")).toBe("Futebol ao vivo");
    expect(routeDefaultTitle("/biblioteca")).toBe("Biblioteca da Esquerda");
    expect(routeDefaultTitle("/unknown")).toBe("");
  });
});
