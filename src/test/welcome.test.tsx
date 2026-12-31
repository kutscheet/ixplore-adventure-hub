import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GuideSetup, Welcome } from "@/routes/index";

describe("Startscherm", () => {
  it("heeft geen keuze voor iXo of stem", () => {
    render(<Welcome onStart={vi.fn()} onTour={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /stem/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /iXo/ })).toBeNull();
  });

  it("opent de directe 360-tour zonder de vragen te starten", () => {
    const onStart = vi.fn(); const onTour = vi.fn();
    render(<Welcome onStart={onStart} onTour={onTour} />);
    fireEvent.click(screen.getByRole("button", { name: "Direct naar de 360°-tour →" }));
    expect(onTour).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("start de ontdekking via de hoofdknop", () => {
    const onStart = vi.fn();
    render(<Welcome onStart={onStart} onTour={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Start mijn ontdekking →" }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("wisselt elke 15 seconden van quote en kan pauzeren", () => {
    vi.useFakeTimers();
    try {
      render(<Welcome onStart={vi.fn()} onTour={vi.fn()} />);
      act(() => { vi.advanceTimersByTime(15000); });
      expect(screen.getByText("Technologie wordt pas waardevol")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Pauzeer wisselende teksten" }));
      act(() => { vi.advanceTimersByTime(30000); });
      expect(screen.getByText("Technologie wordt pas waardevol")).toBeInTheDocument();
      expect(screen.queryByText("Van nieuwsgierig naar concreet:")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

function renderSetup(overrides: Partial<React.ComponentProps<typeof GuideSetup>> = {}) {
  const props = { guideEnabled: true, voiceEnabled: false, onGuideEnabledChange: vi.fn(), onVoiceEnabledChange: vi.fn(), onBack: vi.fn(), onNext: vi.fn(), ...overrides };
  render(<GuideSetup {...props} />);
  return props;
}

describe("iXo-instellingen", () => {
  it("laat kiezen om zonder iXo verder te gaan", () => {
    const props = renderSetup();
    fireEvent.click(screen.getByRole("button", { name: "Zonder iXo verder" }));
    expect(props.onGuideEnabledChange).toHaveBeenCalledWith(false);
  });

  it("laat de stem aanzetten, standaard uit", () => {
    const props = renderSetup();
    expect(screen.getByRole("button", { name: "Stem uit" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Stem aan" }));
    expect(props.onVoiceEnabledChange).toHaveBeenCalledWith(true);
  });

  it("schakelt de stemkeuze uit zonder iXo", () => {
    renderSetup({ guideEnabled: false });
    expect(screen.getByRole("button", { name: "Stem aan" })).toBeDisabled();
  });

  it("laat iXo verdrietig kijken als er zonder hem verder gaat", () => {
    renderSetup({ guideEnabled: false });
    expect(document.querySelector(".ixo-guide.ixo-sad")).not.toBeNull();
  });

  it("houdt iXo opgewekt als hij als gids meedoet", () => {
    renderSetup();
    expect(document.querySelector(".ixo-guide")).not.toBeNull();
    expect(document.querySelector(".ixo-sad")).toBeNull();
  });
});
