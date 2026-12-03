"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  measureTextareaCaret,
  type CaretCoordinates,
} from "./textarea-caret-position";

const IDLE: CaretCoordinates = { top: 0, left: 0, height: 16 };

export function useDosBlockCaret(
  textareaRef: RefObject<HTMLTextAreaElement | null>,
  value: string,
  active: boolean
) {
  const [caret, setCaret] = useState<CaretCoordinates>(IDLE);
  const rafRef = useRef<number | null>(null);

  const measure = useCallback(() => {
    const el = textareaRef.current;
    if (!el || !active) return;
    const index =
      document.activeElement === el
        ? (el.selectionStart ?? 0)
        : el.value.length === 0
          ? 0
          : (el.selectionStart ?? 0);
    setCaret(measureTextareaCaret(el, index));
  }, [active, textareaRef]);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      measure();
    });
  }, [measure]);

  useLayoutEffect(() => {
    measure();
  }, [value, active, measure]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el || !active) return;

    const ro = new ResizeObserver(() => scheduleMeasure());
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, scheduleMeasure, textareaRef]);

  useLayoutEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { caret, scheduleMeasure };
}