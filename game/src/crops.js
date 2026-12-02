// The crop catalogue: four original crops with different grow times, seed
// costs and harvest values, plus the season bonus each one loves.

export const CROPS = {
  sproutpea: {
    id: 'sproutpea',
    name: 'Sproutpea',
    seedCost: 4,
    sellPrice: 11,
    growDays: 1,
    stages: 3,
    loves: 'rain',
    fruit: '#8fe388',
    flower: '#e8ffd8',
    blurb: 'Fast and forgiving. Loves rain.',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    seedCost: 9,
    sellPrice: 26,
    growDays: 2,
    stages: 4,
    loves: 'sunny',
    fruit: '#ffb03a',
    flower: '#ffd76e',
    blurb: 'Sweet in full sun. Pays in 2 days.',
  },
  emberpepper: {
    id: 'emberpepper',
    name: 'Emberpepper',
    seedCost: 16,
    sellPrice: 52,
    growDays: 3,
    stages: 4,
    loves: 'sunny',
    fruit: '#e5533d',
    flower: '#ff9d7a',
    blurb: 'Slow heat, big payout. Sunny days.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 26,
    sellPrice: 95,
    growDays: 4,
    stages: 5,
    loves: 'cloudy',
    fruit: '#b8a7e8',
    flower: '#e6defc',
    blurb: 'The season prize. Needs 4 calm days.',
  },
};

export const CROP_ORDER = ['sproutpea', 'sunberry', 'emberpepper', 'moonmelon'];

/** Growth stage (0..stages-1) for a crop at the given growth fraction. */
export function stageOf(crop, growth) {
  const stages = crop.stages;
  return Math.min(stages - 1, Math.floor(growth * stages));
}

/** True when the crop is fully grown and ready to pick. */
export function isRipe(crop, growth) {
  return growth >= 1;
}
