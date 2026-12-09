// Timeline: absolute timing of every scene + cue points (local to each scene's audio, seconds).
// Cue times come from ElevenLabs word timestamps (scene 3 from silence detection).
const FPS = 30;
const W = 1920, H = 1080;

const SEGMENTS = [
  // id, audio file, duration (s), gap before (chapter card / breath), hold after (countdown etc.)
  { id: 's1', audio: 's1.mp3', dur: 23.80, gap: 1.0, hold: 0.0, chapter: null },
  { id: 's2', audio: 's2.mp3', dur: 42.27, gap: 1.6, hold: 0.0, chapter: 'I · KNOW YOUR WORLD' },
  { id: 's3', audio: 's3.mp3', dur: 67.40, gap: 1.6, hold: 6.0, chapter: 'II · THE WIND TRADE' },
  { id: 's4', audio: 's4.mp3', dur: 49.71, gap: 1.2, hold: 6.0, chapter: 'III · THE FEVER' },
  { id: 's5', audio: 's5.mp3', dur: 40.28, gap: 1.4, hold: 0.6, chapter: 'IV · THE SILENCE' },
  { id: 's6', audio: 's6.mp3', dur: 45.01, gap: 1.6, hold: 0.0, chapter: 'V · MYTH vs. RECORD' },
  { id: 's6b', audio: 's6b.mp3', dur: 58.67, gap: 1.6, hold: 0.0, chapter: 'VI · THE BUBBLE PATTERN' },
  { id: 's7', audio: 's7.mp3', dur: 18.99, gap: 1.6, hold: 0.0, chapter: 'ALTERNATE ENDING' },
  { id: 's8', audio: 's8.mp3', dur: 31.56, gap: 1.6, hold: 0.0, chapter: 'VII · TODAY' },
];
const END_CARD = 'end';

// compute absolute starts
(function () {
  let t = 0;
  for (const s of SEGMENTS) {
    s.from = t;            // scene visual starts (incl. gap)
    s.start = t + s.gap;   // audio starts
    s.end = s.start + s.dur;
    s.to = s.end + s.hold; // scene visual ends
    t = s.to;
  }
  SEGMENTS.endCardFrom = t;
})();
const TOTAL = 420.0; // 7:00 exactly; remainder is the end card
SEGMENTS.push({ id: 'end', from: SEGMENTS.endCardFrom, start: SEGMENTS.endCardFrom, end: TOTAL, to: TOTAL, gap: 0, hold: 0, chapter: null });

const CUES = {
  s1: { bulb: 0, house: 1.6, neighbor: 3.5, wages: 5.7, y1636: 8.5, amsterdam: 10.6, decide: 13.0, buy: 14.0,
        welcome: 15.36, stories: 18.2, choices: 20.5, history: 21.9 },
  s2: { start: 0, notDutch: 2.3, ottoman: 4.7, europe: 6.2, booming: 8.6, ships: 10.8, merchants: 13.8,
        want: 16.4, showoff: 18.1, perfect: 20.2, rare: 21.5, beautiful: 22.3, newx: 23.4, flames: 24.2,
        why: 27.7, today: 29.1, virus: 31.7, sick: 34.8, impossible: 36.3, rarity: 38.8, prestige: 39.9, mix: 40.9 },
  s3: { fictional: 0, world: 3.0, jan: 5.5, cloth: 7.0, saved: 8.4, years: 10.6, winter: 14.1, taverns: 16.7,
        winter2: 20.3, ground: 21.3, changes: 23.1, paper: 25.5, promise: 27.0, spring: 28.2, tenTimes: 31.1,
        name: 35.4, windhandel: 37.3, windTrade: 38.5, air: 39.7, historians: 41.3, neighbor: 45.4, sold3x: 48.2,
        leans: 50.9, fool: 52.4, onlyUp: 53.8, so: 55.7, decision: 56.5, optA: 57.8, optB: 61.5, pause: 63.1,
        choose: 64.2, comments: 64.9, aorb: 66.3 },
  s4: { bought: 0, incredible: 1.5, climb: 4.0, thousand: 7.0, two: 8.5, six: 9.8, top: 10.8, semper: 14.2,
        five: 17.3, craftsman: 19.2, oneBulb: 22.1, seventeen: 23.2, everyone: 25.4, baker: 27.6, carpenter: 28.4,
        neighbor: 29.4, talking: 30.4, voice: 32.7, more: 35.3, fomo: 38.5, years400: 39.4, decision: 42.9,
        optA: 44.3, optB: 47.2 },
  s5: { feb: 0, haarlem: 2.6, auction: 3.6, price: 5.8, nobodyBids: 7.1, nobody: 8.6, news: 9.8, refuse: 13.4,
        collapse: 16.1, look: 17.8, who: 19.6, noBuyers: 21.4, borrow: 23.0, courts: 27.6, end: 31.7, pct: 35.3,
        wind: 38.3, blown: 39.4 },
  s6: { honest: 0, pamphlets: 5.4, book: 8.5, houses: 13.6, collapsing: 15.7, goldgar: 17.7, records: 21.3,
        wealthy: 23.7, bankruptcies: 28.2, economy: 31.2, growing: 32.5, golden: 33.6, losing: 35.5, myth: 38.4,
        fortunes: 39.8, real: 43.4 },
  s6b: { economists: 0, bubble: 3.2, five: 6.7, st1: 8.1, flower: 10.7, tech: 11.9, inv: 13.2, st2: 15.0,
         rise: 16.2, early: 17.6, st3: 20.0, euphoria: 21.0, wantsIn: 22.4, high: 26.4, st4: 27.9, sells: 29.1,
         st5: 31.5, panic: 32.9, exit: 33.8, door: 36.5, minsky: 38.7, kindle: 41.8, e1637: 45.7, e1840: 48.0,
         e1929: 50.0, e2000: 52.1, e2008: 54.0, different: 56.1, same: 57.4 },
  s7: { waited: 0, missed: 3.0, future: 5.7, celebrate: 6.9, fool: 9.0, shop: 11.4, savings: 12.6, sleep: 13.7,
        sometimes: 14.9, nothing: 17.8 },
  s8: { changed: 0, behavior: 1.5, newTulip: 3.3, paper: 6.1, voice: 7.8, question: 10.9, crowd: 14.0, worth: 15.2,
        choose: 17.4, aorb: 19.0, comments: 20.4, next: 21.8, london: 23.1, southSea: 25.3, newton: 27.0, subscribe: 30.0 },
};

if (typeof module !== 'undefined') module.exports = { FPS, W, H, SEGMENTS, CUES, TOTAL };
