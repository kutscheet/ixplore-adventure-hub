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
  const pause = vi.fn();
  const resume = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak, cancel, pause, resume, getVoices: () => [] },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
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

  it("pauzeert en hervat dezelfde uitleg met de afspeelknop", () => {
    render(<IxoGuide message="Uitleg." voiceEnabled onVoiceEnabledChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^Pauzeer iXo$/ }));
    expect(pause).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /^Speel de uitleg van iXo af$/ }));
    expect(resume).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it("beweegt de ogen en kantelt beperkt zonder zijn vaste plek te verplaatsen", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: !query.includes("reduce)"), media: query, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    }));
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => window.setTimeout(() => callback(performance.now()), 16));
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => window.clearTimeout(id));
    const { container } = render(<IxoGuide message="Welkom." featured voiceEnabled={false} onVoiceEnabledChange={vi.fn()} />);
    const guide = container.querySelector<HTMLDivElement>(".ixo-guide")!;
    const event = new Event("pointermove");
    Object.assign(event, { pointerType: "mouse", clientX: 1000, clientY: 500 });
    act(() => { window.dispatchEvent(event); vi.advanceTimersByTime(1200); });
    const x = parseFloat(guide.style.getPropertyValue("--ixo-eye-x"));
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThanOrEqual(4);
    const pupilPosition = container.querySelector(".ixo-pupils")?.getAttribute("transform");
    expect(pupilPosition).toContain(`translate(${x} `);
    expect(guide.style.transform).toBe("");
    expect(guide.style.getPropertyValue("--ixo-side")).toBe("");
    expect(parseFloat(guide.style.getPropertyValue("--ixo-yaw"))).toBeGreaterThan(0);
    expect(parseFloat(guide.style.getPropertyValue("--ixo-yaw"))).toBeLessThanOrEqual(5);
    const driftX = parseFloat(guide.style.getPropertyValue("--ixo-drift-x"));
    const driftY = parseFloat(guide.style.getPropertyValue("--ixo-drift-y"));
    expect(driftX).toBeGreaterThan(0);
    expect(driftX).toBeLessThanOrEqual(76);
    expect(Math.abs(driftY)).toBeLessThanOrEqual(76);
    act(() => vi.advanceTimersByTime(3500));
    expect(Math.abs(parseFloat(guide.style.getPropertyValue("--ixo-eye-x")))).toBeLessThan(0.02);
    expect(Math.abs(parseFloat(guide.style.getPropertyValue("--ixo-yaw")))).toBeLessThan(0.025);
    expect(Math.abs(parseFloat(guide.style.getPropertyValue("--ixo-drift-x")))).toBeLessThan(0.02);
    expect(Math.abs(parseFloat(guide.style.getPropertyValue("--ixo-drift-y")))).toBeLessThan(0.02);
  });

  it("reageert niet op de cursor bij verminderde beweging", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: query.includes("reduce)"), media: query, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    }));
    const { container } = render(<IxoGuide message="Welkom." voiceEnabled={false} onVoiceEnabledChange={vi.fn()} />);
    const event = new Event("pointermove");
    Object.assign(event, { pointerType: "mouse", clientX: 1000, clientY: 500 });
    fireEvent(window, event);
    expect(container.querySelector<HTMLDivElement>(".ixo-guide")!.style.getPropertyValue("--ixo-eye-x")).toBe("");
    expect(container.querySelector<HTMLDivElement>(".ixo-guide")!.style.getPropertyValue("--ixo-yaw")).toBe("");
    expect(container.querySelector<HTMLDivElement>(".ixo-guide")!.style.getPropertyValue("--ixo-drift-x")).toBe("");
    expect(container.querySelector<HTMLDivElement>(".ixo-guide")!.style.getPropertyValue("--ixo-drift-y")).toBe("");
  });
});

describe("iXo's tekstwolk", () => {
  it("kan worden gesloten zodat de pagina eronder leesbaar is", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    render(<IxoGuide message="Korte uitleg." voiceEnabled={false} onVoiceEnabledChange={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Korte uitleg.");
    fireEvent.click(screen.getByRole("button", { name: "Sluit de uitleg van iXo" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
