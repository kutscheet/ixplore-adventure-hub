/** Kiest een vrije plek voor iXo en zijn tekstwolk; inhoud en bediening gaan altijd voor. */
export interface Box { left: number; top: number; right: number; bottom: number }
/** Bediening weegt zwaarder dan tekst, zodat knoppen als laatste geraakt worden. */
export interface Obstacle extends Box { weight: number }
export interface Size { width: number; height: number }

export const BUBBLE_SIDES = ["left-bottom", "left-top", "above-end", "below-end", "right-bottom", "right-top", "above-start", "below-start"] as const;
export type BubbleSide = (typeof BUBBLE_SIDES)[number];

export interface IxoPlacement { x: number; y: number; bubble: BubbleSide; overlap: number }

const CLEARANCE = 10;
const GAP = 12;

function overlap(a: Box, b: Box, clearance: number) {
  const width = Math.min(a.right, b.right + clearance) - Math.max(a.left, b.left - clearance);
  const height = Math.min(a.bottom, b.bottom + clearance) - Math.max(a.top, b.top - clearance);
  return width > 0 && height > 0 ? width * height : 0;
}

function blocked(box: Box, obstacles: Obstacle[], clearance: number) {
  let total = 0;
  for (const obstacle of obstacles) total += overlap(box, obstacle, clearance) * obstacle.weight;
  return total;
}

function outside(box: Box, area: Box) {
  return Math.max(0, area.left - box.left) + Math.max(0, box.right - area.right)
    + Math.max(0, area.top - box.top) + Math.max(0, box.bottom - area.bottom);
}

export function bubbleBox(ixo: Box, side: BubbleSide, size: Size): Box {
  let left = ixo.left;
  let top = ixo.top;
  if (side.startsWith("left")) left = ixo.left - GAP - size.width;
  else if (side.startsWith("right")) left = ixo.right + GAP;
  else if (side.endsWith("end")) left = ixo.right - size.width;
  if (side.startsWith("above")) top = ixo.top - GAP - size.height;
  else if (side.startsWith("below")) top = ixo.bottom + GAP;
  else if (side.endsWith("bottom")) top = ixo.bottom - size.height;
  return { left, top, right: left + size.width, bottom: top + size.height };
}

/**
 * Thuis is rechtsonder. iXo verhuist alleen als hij of zijn tekstwolk daar iets bedekt,
 * en kiest dan de dichtstbijzijnde plek langs de rand met de minste hinder.
 */
export function chooseIxoPlacement({ area, ixo, bubble, obstacles }: {
  area: Box; ixo: Size; bubble: Size | null; obstacles: Obstacle[];
}): IxoPlacement {
  const right = Math.max(area.left, area.right - ixo.width);
  const bottom = Math.max(area.top, area.bottom - ixo.height);
  const steps = [1, 0.75, 0.5, 0.25, 0];
  const xAt = (t: number) => area.left + (right - area.left) * t;
  const yAt = (t: number) => area.top + (bottom - area.top) * t;
  // Voorkeur: rechterrand van onder naar boven, dan de onderrand, dan de linkerrand.
  const spots: [number, number][] = [
    ...steps.map((t): [number, number] => [right, yAt(t)]),
    ...[0.75, 0.5, 0.25].map((t): [number, number] => [xAt(t), bottom]),
    ...steps.map((t): [number, number] => [area.left, yAt(t)]),
  ];
  const options: { spot: IxoPlacement; own: number; index: number; side: number; misplaced: number }[] = [];
  spots.forEach(([x, y], index) => {
    const box = { left: x, top: y, right: x + ixo.width, bottom: y + ixo.height };
    const own = blocked(box, obstacles, CLEARANCE);
    const sides = bubble ? BUBBLE_SIDES : (["left-bottom"] as const);
    sides.forEach((bubbleSide, side) => {
      let covered = own;
      let misplaced = 0;
      if (bubble) {
        const speech = bubbleBox(box, bubbleSide, bubble);
        covered += blocked(speech, obstacles, CLEARANCE / 2);
        misplaced = outside(speech, area);
      }
      options.push({ spot: { x, y, bubble: bubbleSide, overlap: covered }, own, index, side, misplaced });
    });
  });
  // Is er ergens een helemaal vrije plek, dan wint de plek het dichtst bij huis.
  // Anders blijft iXo zo dicht mogelijk bij huis op een plek waar hij zelf niets bedekt; alleen zijn tijdelijke tekstwolk zoekt de minste hinder.
  const free = options.some((option) => option.spot.overlap === 0 && option.misplaced === 0);
  let best: IxoPlacement | null = null;
  let bestCost = Infinity;
  for (const option of options) {
    const cost = (option.misplaced > 0 ? 1e18 + option.misplaced * 1e12 : 0)
      + (free
        ? (option.spot.overlap > 0 ? 1e9 : 0) + option.index * 10 + option.side
        : (option.own > 0 ? 1e12 + option.own * 1e6 : 0) + option.index * 3e4 + (option.spot.overlap - option.own));
    if (cost < bestCost) { bestCost = cost; best = option.spot; }
  }
  return best ?? { x: right, y: bottom, bubble: "left-bottom", overlap: 0 };
}
