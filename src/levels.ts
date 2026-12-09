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
    presents: [
      { x: 150, w: 70 },
      { x: 470, w: 80 },
      { x: 800, w: 70 },
    ],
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
    garlands: [
      { x1: 40, x2: 260, y: 400 },
      { x1: 300, x2: 560, y: 330 },
      { x1: 500, x2: 700, y: 250 },
      { x1: 640, x2: 800, y: 170 },
      { x1: 760, x2: 930, y: 300 },
    ],
    presents: [
      { x: 120, w: 70 },
      { x: 420, w: 70 },
      { x: 660, w: 80 },
    ],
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
    garlands: [
      { x1: 70, x2: 250, y: 410 },
      { x1: 270, x2: 470, y: 330 },
      { x1: 450, x2: 640, y: 250 },
      { x1: 620, x2: 780, y: 180 },
      { x1: 740, x2: 920, y: 270 },
    ],
    presents: [
      { x: 80, w: 60 },
      { x: 330, w: 60 },
      { x: 560, w: 70 },
      { x: 840, w: 60 },
    ],
    peopleDelay: [3.5, 5.5],
    personSpeed: 120,
  },
];
