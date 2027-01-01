// Udon Thani's hand-made parts: the city pillar shrine, the two great temples, the founder's monument
// and the giant yellow ducks of Nong Prajak lake.
import { M, temple, chedi, spire, square } from '../../build.js';
export const mods = {};
const GOLD = 0xd9a02f, WHITE = 0xeae5d8, BRONZE = 0x3b2f22;
function duck(b, x, y, ang, s = 1) {
  b.at(x, y, ang, 0.12).size(s);
  b.ink(0xffd21e, M.plain);
  b.box(0, 0, 0, 12, 2.8, 8, 0.82);
  b.box(4.0, 2.2, 0, 5.2, 4.6, 5.4, 0.92);
  b.box(-5.2, 2.2, 0, 2.8, 3.4, 4.4, 0.55);
  b.ink(0xff8a1e, M.plain);
  b.box(6.8, 3.0, 0, 2.8, 1.2, 3.6, 0.75);
  b.box(6.6, 4.3, 0, 1.5, 0.7, 2.4, 0.8);
  b.ink(0x1b1b1b, M.plain);
  for (const q of [1, -1]) b.box(5.2, 5.2, q * 2.55, 0.8, 0.9, 0.35);
  b.size(1 / s);
  return b;
}
export const landmarks = [
  {
    name: 'City Pillar Shrine',
    x: -17,
    y: 149,
    f(b) {
      b.at(-17, 149, 0, 0);
      b.ink(WHITE, M.stone).box(0, 0, 0, 20, 1.4, 15).box(0, 1.4, 0, 16, 0.9, 11, 0.92);
      b.ink(0xf2ede0, M.white);
      for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 5.6, 2.3, q * 3.6, 1.3, 6.4, 1.3);
      b.box(0, 2.3, 0, 8.6, 5.8, 5.6);
      b.ink(0x8a1f1a, M.plain).box(0, 2.3, 3.0, 3.2, 4.8, 0.22).box(0, 2.3, -3.0, 3.2, 4.8, 0.22);
      b.ink(GOLD, M.gold).box(0, 8.1, 0, 11, 0.8, 7.4, 0.8);
      spire(b, 4.2, 8.9, 12, 4);
      b.ink(GOLD, M.gold).loft([[2.4, 6.2], [2.2, 7.4], [1.6, 8.1]], square);
      b.rod([0, 8.5, 0], [0, 18.5, 0], 0.4, 0.1, 6);
    },
  },
  {
    name: 'Wat Phothisomphon',
    x: -963,
    y: 196,
    f(b) {
      b.at(-963, 178, 0, 0);
      temple(b, 30, 13, 14);
      b.at(-963, 214, 0, 0);
      chedi(b, 11, 40, { c: GOLD, base: WHITE });
      b.ink(GOLD, M.gold).rod([0, 39.5, 0], [0, 46, 0], 0.35, 0.08, 6);
    },
  },
  {
    name: 'Wat Matchimawat',
    x: 294,
    y: 379,
    f(b) {
      b.at(294, 372, 0, 0);
      temple(b, 27, 12, 13);
      b.at(318, 390, 0, 0);
      chedi(b, 5.6, 16, { c: 0xc9925a, m: M.stone, base: 0xd8cfbd });
    },
  },
  {
    name: 'Prince Prachaksinlapakhom Monument',
    x: 639,
    y: -871,
    f(b) {
      b.at(639, -871, 0, 0);
      b.ink(0x6b6b6b, M.stone).box(0, 0, 0, 11, 1.2, 11, 0.88).box(0, 1.2, 0, 6.2, 2.6, 6.2, 0.86);
      b.ink(BRONZE, M.metal);
      b.box(0, 3.8, 0, 2.5, 3.9, 1.6, 0.82);
      b.box(0, 7.7, 0, 1.1, 1.2, 1.1, 0.9);
      b.box(0, 8.9, 0, 1.5, 0.35, 1.5, 0.7);
      b.rod([0.8, 6.3, 0.1], [1.7, 5.6, 0.5], 0.26, 0.22, 5);
      b.rod([1.7, 5.6, 0.5], [3.9, 6.3, 0.9], 0.16, 0.06, 4);
      b.rod([-0.8, 6.3, 0.1], [-1.2, 4.6, 0.2], 0.24, 0.2, 5);
    },
  },
  {
    name: 'Giant ducks of Nong Prajak',
    x: -480,
    y: 610,
    f(b) {
      duck(b, -480, 610, 0.5, 1);
      duck(b, -545, 560, 0.9, 0.82);
    },
  },
];
