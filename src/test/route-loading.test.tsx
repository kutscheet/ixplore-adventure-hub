import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouteLoading } from "@/components/ix/RouteLoading";

describe("Overgang naar de persoonlijke route", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("opent de route automatisch na het korte laadscherm, precies één keer", () => {
    const onComplete = vi.fn();
    render(<RouteLoading onComplete={onComplete} />);
    act(() => vi.advanceTimersByTime(2399));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("stopt de overgang wanneer het laadscherm verdwijnt", () => {
    const onComplete = vi.fn();
    const { unmount } = render(<RouteLoading onComplete={onComplete} />);
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("focust de titel slechts één keer zonder het scherm te verschuiven", () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    try {
      render(<RouteLoading onComplete={vi.fn()} />);
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      act(() => vi.advanceTimersByTime(1200));
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      focus.mockRestore();
    }
  });
});