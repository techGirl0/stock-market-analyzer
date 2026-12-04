"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), ' +
  'select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard behaviour every modal dialog shares: Escape closes, Tab cycles
 * inside the dialog, and focus returns to whatever opened it. One
 * implementation so the dialogs cannot drift (the watchlist dialogs and the
 * portfolio modal all use it).
 */
export function useFocusTrap(
  dialogRef: RefObject<HTMLElement | null>,
  onEscape: () => void,
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const capturedRef = useRef(false);

  // Capture the trigger during the first render, BEFORE autoFocus moves
  // focus into the dialog (an effect would run too late for that).
  if (!capturedRef.current && typeof document !== "undefined") {
    capturedRef.current = true;
    triggerRef.current = document.activeElement as HTMLElement | null;
  }

  // Give focus back when the dialog closes.
  useEffect(() => {
    return () => {
      triggerRef.current?.focus();
    };
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        onEscape();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = Array.from(el!.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [dialogRef, onEscape]);
}
