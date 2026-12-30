import { glazes } from "./vessel";
import type { Design } from "./studio";

export const stages = [
  "Drying",
  "Bisque firing",
  "Glazing",
  "Glaze firing",
  "Cooling",
] as const;

type UpcomingPiece = {
  name: string;
  stage: (typeof stages)[number];
  note: string;
  release?: string;
  design: Partial<Design>;
};

// Add upcoming pieces here. Remove each one when it leaves the queue.
export const upcoming: UpcomingPiece[] = [];

// Examples only. These do not turn on the kiln.
// A design can also be copied from the design field of a commission record.
export const sampleBatch: UpcomingPiece[] = [
  {
    name: "Tidepool mug",
    stage: "Cooling",
    note: "A speckled celadon mug. Once it cools, the handle and glaze get a final check.",
    design: {
      form: "Mug",
      Height: 13,
      glaze: glazes.Celadon,
      pattern: 1,
      Gloss: 80,
    },
  },
  {
    name: "Indigo bowl",
    stage: "Glaze firing",
    note: "A deep cobalt bowl with an ivory rim. The final blue will show after firing.",
    design: {
      form: "Bowl",
      Height: 7,
      glaze: glazes.Cobalt,
      pattern: 3,
      secondary: glazes.Ivory,
      rim: 15,
      Gloss: 90,
    },
  },
  {
    name: "Dune vase",
    stage: "Drying",
    note: "Narrow flutes run up to the shoulder. Next comes the first firing, then a honey glaze.",
    design: {
      Height: 78,
      Belly: 51,
      Neck: 12,
      Flutes: 80,
      glaze: glazes.Honey,
      Gloss: 38,
    },
  },
];
