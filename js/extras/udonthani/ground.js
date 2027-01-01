// Ground that belongs to the hand-made parts. The workers read this too: numbers only, no three.js, nothing from the page.
// west, south, east, north
const PLOTS = [
  [-36, 128, 22, 172], // City Pillar Shrine
  [-1002, 164, -922, 236], // Wat Phothisomphon
  [252, 344, 336, 418], // Wat Matchimawat
  [612, -898, 666, -844], // Prince Prachaksinlapakhom Monument
];
export const cleared = (x, y) => PLOTS.some(([w, s, e, n]) => x > w && x < e && y > s && y < n);
