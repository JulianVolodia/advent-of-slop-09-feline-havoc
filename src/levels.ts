// The levels: where the paper chains hang, where the presents stand to hide behind, how often people walk past,
// and what the room looks like. Coordinates are in the 960 by 540 play area. A garland's y is the height of its top
// edge, where the cat stands.

export const FLOOR = 470;

export type Garland = { x1: number; x2: number; y: number };
export type Present = { x: number; w: number };
// What the room is furnished with: the wall and floor colours, and the piece of furniture that makes it recognisable.
export type Theme = {
  wallTop: string;
  wallBottom: string;
  dots: string;
  floor: string;
  floorDark: string;
  room: 'parlour' | 'hall' | 'attic';
};
export type Level = {
  name: string;
  theme: Theme;
  garlands: readonly Garland[];
  presents: readonly Present[];
  // On a level with boxes the cat can drop from a chain into a present and hide inside it. Otherwise presents are only decoration.
  boxes: boolean;
  // A switch on the floor. Standing on it presses it and wakes a hidden disco ball, once per run.
  secret: { x: number } | null;
  // Seconds between two people walking past: from, to.
  peopleDelay: readonly [number, number];
  // Pixels per second that a person walks at.
  personSpeed: number;
};

export const LEVELS: readonly Level[] = [
  {
    name: 'Parlour / Salon',
    theme: {
      wallTop: '#4a2430',
      wallBottom: '#7a3d35',
      dots: 'rgba(255, 220, 180, 0.07)',
      floor: '#8a5530',
      floorDark: '#5e3a1f',
      room: 'parlour',
    },
    garlands: [
      { x1: 60, x2: 300, y: 380 },
      { x1: 380, x2: 640, y: 300 },
      { x1: 560, x2: 820, y: 220 },
      { x1: 700, x2: 920, y: 140 },
    ],
    // Each box sits under the end of a chain, so the cat can drop into it from there.
    presents: [
      { x: 270, w: 80 },
      { x: 610, w: 80 },
      { x: 780, w: 70 },
    ],
    boxes: true,
    secret: null,
    peopleDelay: [7, 11],
    personSpeed: 80,
  },
  {
    name: 'Crowded hall / Zatłoczony hol',
    theme: {
      wallTop: '#1d3b4f',
      wallBottom: '#2f5e6e',
      dots: 'rgba(200, 240, 255, 0.06)',
      floor: '#7d8b94',
      floorDark: '#5d6a73',
      room: 'hall',
    },
    // Three rows: a long low one across the hall, two short ones above it, and one more at the top to jump up to.
    garlands: [
      { x1: 30, x2: 300, y: 400 },
      { x1: 360, x2: 600, y: 400 },
      { x1: 660, x2: 930, y: 400 },
      { x1: 180, x2: 420, y: 305 },
      { x1: 520, x2: 780, y: 305 },
      { x1: 560, x2: 800, y: 200 },
    ],
    presents: [
      { x: 120, w: 70 },
      { x: 420, w: 70 },
      { x: 660, w: 80 },
    ],
    boxes: false,
    secret: { x: 560 },
    peopleDelay: [5, 8],
    personSpeed: 100,
  },
  {
    name: 'Attic / Strych',
    theme: {
      wallTop: '#262223',
      wallBottom: '#3f3428',
      dots: 'rgba(255, 255, 255, 0.03)',
      floor: '#4f3a26',
      floorDark: '#33241a',
      room: 'attic',
    },
    // A zigzag up the attic: short chains alternating left and right, climbing to the top.
    garlands: [
      { x1: 60, x2: 200, y: 400 },
      { x1: 300, x2: 440, y: 320 },
      { x1: 60, x2: 200, y: 240 },
      { x1: 300, x2: 440, y: 160 },
      { x1: 520, x2: 700, y: 240 },
      { x1: 740, x2: 900, y: 330 },
    ],
    presents: [
      { x: 80, w: 60 },
      { x: 330, w: 60 },
      { x: 560, w: 70 },
      { x: 840, w: 60 },
    ],
    boxes: false,
    secret: null,
    peopleDelay: [3.5, 5.5],
    personSpeed: 120,
  },
];
