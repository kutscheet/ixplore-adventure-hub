import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TechnologyPlanets } from "@/routes/index";
import { techs } from "@/lib/experience";

// Regel: ben je langs elke technologie gegaan (ja of nee), dan gaat de tour
// vanzelf door naar "maak mijn route".
describe("Technologiestap", () => {
  it("gaat automatisch door naar de route zodra elke technologie is beantwoord", async () => {
    const onChange = vi.fn();
    const onDone = vi.fn();
    render(<TechnologyPlanets chosen={[]} onChange={onChange} onDone={onDone} />);

    for (let i = 0; i < techs.length; i++) {
      fireEvent.click(screen.getByRole("button", { name: /^Ja, .* is relevant$/ }));
    }

    expect(onChange).toHaveBeenCalledTimes(techs.length);
    expect(onDone).not.toHaveBeenCalled();

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), { timeout: 4000 });
  });

  it("blijft op de stap zolang er nog technologieën open zijn", () => {
    const onDone = vi.fn();
    render(<TechnologyPlanets chosen={[]} onChange={vi.fn()} onDone={onDone} />);

    fireEvent.click(screen.getByRole("button", { name: /^Nee, .* is niet relevant$/ }));

    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText(`1 van ${techs.length} technologieën bekeken`)).toBeInTheDocument();
  });
});
