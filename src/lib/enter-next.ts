import { useEffect, useRef } from "react";

/**
 * Enter duwt de huidige stap door naar de volgende, net als klikken op "Volgende".
 * Enter op een knop, link, meerregelig veld of element met eigen Enter-gedrag
 * (zoals de techniekkaart) blijft daar zelf iets doen.
 */
const INTERACTIVE = 'a, button, textarea, select, [role="button"], [contenteditable="true"]';

export function useEnterToNext(onNext: () => void, enabled: boolean) {
  const next = useRef(onNext);
  next.current = onNext;

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.closest(INTERACTIVE)) return;
      e.preventDefault();
      next.current();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}
