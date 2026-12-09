import { useEffect, useState } from "react";

/** Detects DOM Fullscreen API or browser fullscreen mode (e.g. F11). */
export function isFullscreenActive() {
  if (typeof document === "undefined") return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  const apiFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  const browserFullscreen = typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(display-mode: fullscreen)").matches;
  return apiFullscreen || browserFullscreen;
}

export function useIsFullscreen() {
  const [fullscreen, setFullscreen] = useState(isFullscreenActive);

  useEffect(() => {
    const sync = () => setFullscreen(isFullscreenActive());
    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    const media = typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: fullscreen)")
      : null;
    media?.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      media?.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  return fullscreen;
}
