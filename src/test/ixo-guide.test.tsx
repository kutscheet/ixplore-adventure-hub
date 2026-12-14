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
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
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

  it("spreekt Nederlands alleen wanneer de gebruiker voor spraak heeft gekozen", () => {
    render(<IxoGuide message="Welkom bij deze persoonlijke rondleiding." voiceEnabled onVoiceEnabledChange={vi.fn()} />);
    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = speak.mock.calls[0]?.[0] as Utterance;
    expect(utterance.lang).toBe("nl-NL");
    expect(screen.getByRole("status")).toBeVisible();

    act(() => utterance.onend?.({} as SpeechSynthesisEvent));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("spreekt standaard niet en houdt korte uitleg zonder geluid leesbaar", () => {
    const { rerender } = render(<IxoGuide message="Eerste uitleg." voiceEnabled={false} onVoiceEnabledChange={vi.fn()} />);
    expect(speak).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Eerste uitleg.");

    rerender(<IxoGuide message="Nieuwe uitleg zonder geluid." voiceEnabled={false} onVoiceEnabledChange={vi.fn()} />);

    expect(screen.getByRole("status")).toHaveTextContent("Nieuwe uitleg zonder geluid.");
    expect(speak).not.toHaveBeenCalled();
  });

  it("geeft de stemkeuze door en spreekt pas na het aanzetten", () => {
    const onVoiceEnabledChange = vi.fn();
    const { rerender } = render(<IxoGuide message="Uitleg." voiceEnabled={false} onVoiceEnabledChange={onVoiceEnabledChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Zet de stem van iXo aan" }));
    expect(onVoiceEnabledChange).toHaveBeenCalledWith(true);
    expect(speak).not.toHaveBeenCalled();

    rerender(<IxoGuide message="Uitleg." voiceEnabled onVoiceEnabledChange={onVoiceEnabledChange} />);
    expect(speak).toHaveBeenCalledTimes(1);
  });
});
