import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IxoGuide } from "@/components/ix/IxoGuide";

class Utterance {
  text: string;
  lang = "";
  rate = 1;
  pitch = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: ((event: SpeechSynthesisEvent) => void) | null = null;
  onend: ((event: SpeechSynthesisEvent) => void) | null = null;
  onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null;
  constructor(text: string) { this.text = text; }
}

describe("iXo-gids", () => {
  const speak = vi.fn();
  const cancel = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak, cancel, getVoices: () => [] },
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("spreekt Nederlands en verbergt de ballon zodra iXo klaar is", () => {
    render(<IxoGuide message="Welkom bij deze persoonlijke rondleiding." />);
    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = speak.mock.calls[0]?.[0] as Utterance;
    expect(utterance.lang).toBe("nl-NL");
    expect(screen.getByRole("status")).toBeVisible();

    act(() => utterance.onend?.({} as SpeechSynthesisEvent));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("houdt nieuwe informatie leesbaar wanneer de stem is uitgezet", () => {
    const { rerender } = render(<IxoGuide message="Eerste uitleg." />);
    fireEvent.click(screen.getByRole("button", { name: "Zet de stem van iXo uit" }));
    expect(cancel).toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    rerender(<IxoGuide message="Nieuwe uitleg zonder geluid." />);

    expect(screen.getByRole("status")).toHaveTextContent("Nieuwe uitleg zonder geluid.");
    expect(speak).toHaveBeenCalledTimes(1);
  });
});
