"use client";

import { useEffect } from "react";

function isBrowserZoomKey(e: KeyboardEvent): boolean {
  if (!e.ctrlKey && !e.metaKey) return false;
  if (
    e.key === "+" ||
    e.key === "-" ||
    e.key === "=" ||
    e.key === "_" ||
    e.key === "0"
  ) {
    return true;
  }
  return (
    e.code === "NumpadAdd" ||
    e.code === "NumpadSubtract" ||
    e.code === "Numpad0" ||
    e.code === "Equal" ||
    e.code === "Minus" ||
    e.code === "Digit0"
  );
}

export function PreventBrowserZoom() {
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBrowserZoomKey(e)) {
        e.preventDefault();
      }
    };

    const onGesture = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("gesturestart", onGesture);
    document.addEventListener("gesturechange", onGesture);
    document.addEventListener("gestureend", onGesture);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("gesturestart", onGesture);
      document.removeEventListener("gesturechange", onGesture);
      document.removeEventListener("gestureend", onGesture);
    };
  }, []);

  return null;
}