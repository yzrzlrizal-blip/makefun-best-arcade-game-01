// VOID HARVEST — a small seeded random number generator. The live game
// runs on Math.random through `live()`; the staged screenshots run on a
// seeded stream, so the same seed always stages the same picture.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // Float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // True with probability p.
    chance(p) {
      return next() < p;
    },
    // One element of an array.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}

// The live game's unseeded stream, same shape as a seeded one.
export const liveRng = {
  next: () => Math.random(),
  range: (min, max) => min + Math.random() * (max - min),
  int: (min, max) => min + Math.floor(Math.random() * (max - min + 1)),
  chance: (p) => Math.random() < p,
  pick: (list) => list[Math.floor(Math.random() * list.length)],
};
