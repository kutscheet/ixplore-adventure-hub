import { fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useEnterToNext } from "@/lib/enter-next";

// Regel: Enter duwt door naar de volgende stap, zonder op "Volgende" te klikken.
describe("Enter gaat door naar de volgende stap", () => {
  it("gaat door wanneer Enter in een tekstveld wordt ingedrukt", () => {
    const onNext = vi.fn();
    renderHook(() => useEnterToNext(onNext, true));

    const input = document.createElement("input");
    document.body.append(input);
    fireEvent.keyDown(input, { key: "Enter" });
    input.remove();

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("laat een knop zelf reageren op Enter", () => {
    const onNext = vi.fn();
    renderHook(() => useEnterToNext(onNext, true));

    const button = document.createElement("button");
    document.body.append(button);
    fireEvent.keyDown(button, { key: "Enter" });
    button.remove();

    expect(onNext).not.toHaveBeenCalled();
  });

  it("laat de techniekkaart zelf draaien op Enter", () => {
    const onNext = vi.fn();
    renderHook(() => useEnterToNext(onNext, true));

    const card = document.createElement("div");
    card.setAttribute("role", "button");
    document.body.append(card);
    fireEvent.keyDown(card, { key: "Enter" });
    card.remove();

    expect(onNext).not.toHaveBeenCalled();
  });

  it("doet niets wanneer de stap nog niet door kan", () => {
    const onNext = vi.fn();
    renderHook(() => useEnterToNext(onNext, false));

    fireEvent.keyDown(document, { key: "Enter" });

    expect(onNext).not.toHaveBeenCalled();
  });

  it("negeert Shift+Enter", () => {
    const onNext = vi.fn();
    renderHook(() => useEnterToNext(onNext, true));

    fireEvent.keyDown(document, { key: "Enter", shiftKey: true });

    expect(onNext).not.toHaveBeenCalled();
  });
});
