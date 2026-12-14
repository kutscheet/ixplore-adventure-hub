import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Welcome } from "@/routes/index";

function renderWelcome(overrides: Partial<React.ComponentProps<typeof Welcome>> = {}) {
  const props = {
    onStart: vi.fn(),
    onTour: vi.fn(),
    voiceEnabled: false,
    onVoiceEnabledChange: vi.fn(),
    ...overrides,
  };
  render(<Welcome {...props} />);
  return props;
}

describe("Startscherm", () => {
  it("heeft zonder stem als standaardkeuze", () => {
    renderWelcome();
    expect(screen.getByRole("button", { name: "Zonder stem" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Met stem" })).toHaveAttribute("aria-pressed", "false");
  });

  it("laat de gebruiker expliciet voor iXo's stem kiezen", () => {
    const props = renderWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Met stem" }));
    expect(props.onVoiceEnabledChange).toHaveBeenCalledWith(true);
  });

  it("opent de directe 360-tour zonder de persoonlijke vragen te starten", () => {
    const props = renderWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Direct naar de 360°-tour →" }));
    expect(props.onTour).toHaveBeenCalledTimes(1);
    expect(props.onStart).not.toHaveBeenCalled();
  });

  it("start de persoonlijke route via de aanbevolen hoofdkeuze", () => {
    const props = renderWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Maak mijn persoonlijke route →" }));
    expect(props.onStart).toHaveBeenCalledTimes(1);
    expect(props.onTour).not.toHaveBeenCalled();
  });
});
