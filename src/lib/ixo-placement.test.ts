import { describe, expect, it } from "vitest";
import { bubbleBox, chooseIxoPlacement, type Box, type Obstacle } from "./ixo-placement";

const area: Box = { left: 16, top: 80, right: 1350, bottom: 748 };
const ixo = { width: 120, height: 170 };
const bubble = { width: 336, height: 120 };
const hits = (a: Box, b: Box) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);

describe("slimme plek van iXo", () => {
  it("blijft rechtsonder als daar niets in de weg zit", () => {
    const spot = chooseIxoPlacement({ area, ixo, bubble, obstacles: [{ left: 200, top: 100, right: 900, bottom: 300, weight: 4 }] });
    expect(spot).toMatchObject({ x: 1230, y: 578, bubble: "left-bottom", overlap: 0 });
  });

  it("zwemt weg van een knop op zijn plek en bedekt die ook niet met zijn tekstwolk", () => {
    const button: Obstacle = { left: 1100, top: 600, right: 1340, bottom: 740, weight: 4 };
    const spot = chooseIxoPlacement({ area, ixo, bubble, obstacles: [button] });
    const body = { left: spot.x, top: spot.y, right: spot.x + ixo.width, bottom: spot.y + ixo.height };
    expect(spot.overlap).toBe(0);
    expect(hits(body, button)).toBe(false);
    expect(hits(bubbleBox(body, spot.bubble, bubble), button)).toBe(false);
  });

  it("verplaatst alleen de tekstwolk als iXo zelf vrij staat", () => {
    const text: Obstacle = { left: 880, top: 640, right: 1200, bottom: 740, weight: 2 };
    const spot = chooseIxoPlacement({ area, ixo, bubble, obstacles: [text] });
    expect(spot).toMatchObject({ x: 1230, y: 578, overlap: 0 });
    expect(spot.bubble).not.toBe("left-bottom");
  });

  it("houdt de tekstwolk binnen beeld", () => {
    const narrow: Box = { left: 16, top: 80, right: 500, bottom: 400 };
    const spot = chooseIxoPlacement({ area: narrow, ixo, bubble, obstacles: [] });
    const speech = bubbleBox({ left: spot.x, top: spot.y, right: spot.x + ixo.width, bottom: spot.y + ixo.height }, spot.bubble, bubble);
    expect(speech.left).toBeGreaterThanOrEqual(narrow.left);
    expect(speech.right).toBeLessThanOrEqual(narrow.right);
    expect(speech.top).toBeGreaterThanOrEqual(narrow.top);
    expect(speech.bottom).toBeLessThanOrEqual(narrow.bottom);
  });

  it("raakt liever tekst dan bediening als er geen vrije plek is", () => {
    const obstacles: Obstacle[] = [
      { left: 0, top: 0, right: 700, bottom: 800, weight: 2 },
      { left: 700, top: 0, right: 1400, bottom: 800, weight: 4 },
    ];
    const spot = chooseIxoPlacement({ area, ixo, bubble: null, obstacles });
    expect(spot.x + ixo.width).toBeLessThanOrEqual(700);
  });
});

describe("geen vrije plek voor de tekstwolk", () => {
  it("laat iXo thuis als hij zelf niets bedekt en legt de wolk over tekst in plaats van over een knop", () => {
    const obstacles: Obstacle[] = [
      { left: 800, top: 620, right: 1210, bottom: 740, weight: 20 },
      { left: 0, top: 80, right: 1210, bottom: 600, weight: 2 },
    ];
    const spot = chooseIxoPlacement({ area, ixo, bubble, obstacles });
    expect(spot).toMatchObject({ x: 1230, y: 578 });
    const speech = bubbleBox({ left: spot.x, top: spot.y, right: spot.x + ixo.width, bottom: spot.y + ixo.height }, spot.bubble, bubble);
    expect(hits(speech, obstacles[0]!)).toBe(false);
  });
});
