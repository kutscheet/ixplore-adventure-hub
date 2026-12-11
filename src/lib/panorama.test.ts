import { describe, expect, it } from "vitest";
import { PANORAMA_FILL, panoramaDimensions } from "./panorama";

describe("panorama proportions", () => {
  it("preserves the U-Shape photo ratio instead of stretching it vertically", () => {
    const wall = panoramaDimensions(1920, 446);
    expect(wall.radius * wall.arc / wall.height).toBeCloseTo(1920 / 446);
  });
  it("preserves the proportions of the other panorama photos", () => {
    const wall = panoramaDimensions(1920, 960);
    expect(wall.radius * wall.arc / wall.height).toBeCloseTo(2);
  });
  it("leaves a photo-free joining gap and white filling", () => {
    expect(panoramaDimensions(1920, 446).arc).toBeLessThan(2 * Math.PI);
    expect(PANORAMA_FILL).toBe("#FFFFFF");
  });
});