/** A narrow, photo-free seam avoids pretending unmatched photo edges join. */
export const PANORAMA_ARC = 358;
export const PANORAMA_RADIUS = 20;
export const PANORAMA_FILL = "#FFFFFF";

/** The cylindrical wall has the same width/height ratio as the source photo. */
export function panoramaDimensions(width: number, height: number) {
  if (width <= 0 || height <= 0) throw new Error("Invalid panorama dimensions");
  const arc = (PANORAMA_ARC * Math.PI) / 180;
  return { radius: PANORAMA_RADIUS, arc, height: PANORAMA_RADIUS * arc * height / width };
}