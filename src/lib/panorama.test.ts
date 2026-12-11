import { describe, expect, it } from "vitest";
import { PANORAMA_FILL, panoramaDimensions, panoramaPadding } from "./panorama";

describe("panorama proportions", () => {
  it("pads U-Shape like the startpoint without resizing the sharp photo", () => {
    expect(panoramaPadding(1920, 446)).toEqual({ width: 1920, height: 960, photoY: 257, photoHeight: 446 });
    expect(panoramaPadding(2048, 1024)).toEqual({ width: 2048, height: 1024, photoY: 0, photoHeight: 1024 });
  });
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