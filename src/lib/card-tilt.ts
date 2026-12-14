import type { PointerEvent } from "react";

/** Presentation-only pointer tilt; touch and reduced-motion users keep a flat card. */
export const cardTiltProps = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    card.style.setProperty("--tilt-x", `${-y * 7}deg`);
    card.style.setProperty("--tilt-y", `${x * 7}deg`);
    card.dataset["tilted"] = "true";
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty("--tilt-x");
    event.currentTarget.style.removeProperty("--tilt-y");
    delete event.currentTarget.dataset["tilted"];
  },
  onPointerCancel(event: PointerEvent<HTMLElement>) {
    cardTiltProps.onPointerLeave(event);
  },
};