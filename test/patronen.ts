import type { Beeld } from '../src/domein/beeld';

// Eigen testplaatjes, getekend met een paar regels code. Er zitten geen plaatjes van anderen bij.

type Kleur = readonly [number, number, number];
const WIT: Kleur = [255, 255, 255];
const ZWART: Kleur = [20, 20, 20];
const PETROL: Kleur = [29, 85, 87];
const ROOD: Kleur = [214, 40, 40];
const GEEL: Kleur = [250, 215, 40];
const BLAUW: Kleur = [40, 50, 190];
const MINT: Kleur = [160, 225, 200];
const ROZE: Kleur = [245, 165, 195];
const PAARS: Kleur = [150, 40, 215];

/** Tekent een plaatje; `kleur` zegt per plek welke kleur daar hoort. Randen worden zacht, zoals in een echt plaatje. */
export function teken(breedte: number, hoogte: number, kleur: (x: number, y: number) => Kleur, fijn = 3): Beeld {
  const rgb = new Float32Array(breedte * hoogte * 3);
  for (let y = 0; y < hoogte; y++)
    for (let x = 0; x < breedte; x++)
      for (let i = 0; i < fijn * fijn; i++) {
        const k = kleur(x + ((i % fijn) + 0.5) / fijn, y + (Math.floor(i / fijn) + 0.5) / fijn);
        for (let c = 0; c < 3; c++) rgb[(y * breedte + x) * 3 + c]! += k[c]! / (fijn * fijn);
      }
  return { breedte, hoogte, rgb };
}

/** Herhaalt een motief van b bij h punten. (x, y) loopt binnen het motief van -0,5 tot 0,5. */
const herhaal = (b: number, h: number, verspringt: boolean, motief: (x: number, y: number) => Kleur) => (x: number, y: number) => {
  const laag = Math.floor(y / h);
  const kolom = x / b + (verspringt && laag % 2 ? 0.5 : 0);
  return motief(kolom - Math.floor(kolom) - 0.5, y / h - laag - 0.5);
};

/** Een plaatje dat al uit vakjes bestaat: elk teken is een vakje van `vak` punten. */
export const vakplaatje = (rijen: readonly string[], kleuren: Readonly<Record<string, Kleur>>, vak: number, keer = 3): Beeld => {
  const [b, h] = [rijen[0]!.length, rijen.length];
  return teken(b * vak * keer, h * vak * keer, (x, y) => kleuren[rijen[Math.floor(y / vak) % h]![Math.floor(x / vak) % b]!]!, 1);
};

const bloem = (x: number, y: number, blad: Kleur, hart: Kleur, grond: Kleur): Kleur => {
  const r = Math.hypot(x, y);
  if (r < 0.11) return hart;
  return r < 0.27 + 0.13 * Math.cos(5 * Math.atan2(x, -y)) ? blad : grond;
};
/** Een stof van bloemen, `breed` bij `hoog` punten. Eén motief is 160 bij 90 en verspringt, of 160 bij 160 en staat recht. */
export const bloemenstof = (breed: number, hoog: number, verspringt: boolean) =>
  teken(breed, hoog, herhaal(160, verspringt ? 90 : 160, verspringt, (x, y) => bloem(x, verspringt ? y * 0.6 : y, ZWART, WIT, WIT)), 2);
const hart = (x: number, y: number) => {
  const [a, b] = [x * 3, -y * 3 + 0.15];
  return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0;
};

/** Hoeft nergens op te lijken, als het maar elke keer hetzelfde is. */
export const ruis = (x: number, y: number) => {
  const v = Math.sin(Math.floor(x) * 127.1 + Math.floor(y) * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const STER = [
  '................',
  '...##......##...',
  '...###....###...',
  '.#.####..####.#.',
  '.##.###..###.##.',
  '.###.##..##.###.',
  '.####.#..#.####.',
  '......#..#......',
  '.####.#..#.####.',
  '.###.##..##.###.',
  '.##.###..###.##.',
  '.#.####..####.#.',
  '...###....###...',
  '...##......##...',
  '................',
  '#......##......#',
];

export type Testpatroon = Readonly<{
  naam: string;
  beeld: () => Beeld;
  /** Maat van het rapport in punten en of het verspringt; null als er geen herhaling is. */
  herhaling: { breed: number; hoog: number; verspringt: boolean } | null;
}>;

export const PATRONEN: readonly Testpatroon[] = [
  {
    naam: 'bloemen recht',
    beeld: () => teken(400, 400, herhaal(120, 120, false, (x, y) => bloem(x, y, PETROL, WIT, WIT))),
    herhaling: { breed: 120, hoog: 120, verspringt: false },
  },
  {
    naam: 'bloemen verspringend',
    beeld: () => teken(420, 400, herhaal(130, 90, true, (x, y) => bloem(x, y * 0.7, ROOD, GEEL, WIT))),
    herhaling: { breed: 130, hoog: 90, verspringt: true },
  },
  {
    naam: 'hartjes',
    beeld: () => teken(400, 440, herhaal(110, 100, true, (x, y) => (hart(x * 1.05, y) ? (hart(x * 2, y * 2) ? WIT : ROOD) : ROZE))),
    herhaling: { breed: 110, hoog: 100, verspringt: true },
  },
  {
    naam: 'schubben',
    beeld: () =>
      teken(400, 400, (x, y) => {
        // Halve cirkels die over elkaar liggen, zoals dakpannen.
        for (let laag = Math.floor(y / 60) + 1; ; laag--) {
          const kolom = Math.round((x - (laag & 1) * 60) / 120) * 120 + (laag & 1) * 60;
          const r = Math.hypot(x - kolom, y - laag * 60);
          if (r < 60 && y <= laag * 60 + 60 && y >= laag * 60 - 60) return r > 48 || (r < 34 && r > 22) ? PETROL : WIT;
          if (laag < -2) return WIT;
        }
      }),
    herhaling: { breed: 120, hoog: 60, verspringt: true },
  },
  {
    naam: 'ruiten in vier kleuren',
    beeld: () =>
      teken(420, 420, herhaal(140, 140, false, (x, y) => {
        const d = Math.abs(x) + Math.abs(y);
        return d < 0.14 ? GEEL : d < 0.3 ? BLAUW : d < 0.46 ? MINT : WIT;
      })),
    herhaling: { breed: 140, hoog: 140, verspringt: false },
  },
  {
    naam: 'ster in vakjes',
    beeld: () => vakplaatje(STER, { '#': ZWART, '.': WIT }, 9),
    herhaling: { breed: 144, hoog: 144, verspringt: false },
  },
  {
    naam: 'bloemen met ruis',
    beeld: () =>
      teken(400, 400, (x, y) => {
        const k = herhaal(120, 120, false, (a, b) => bloem(a, b, PETROL, WIT, WIT))(x, y);
        const r = (ruis(x, y) - 0.5) * 60;
        return [k[0] + r, k[1] + r, k[2] + r];
      }, 1),
    herhaling: { breed: 120, hoog: 120, verspringt: false },
  },
  {
    naam: 'vijf kleuren naast elkaar',
    beeld: () =>
      teken(450, 300, herhaal(200, 100, false, (x, y) => {
        const vak = Math.floor((x + 0.5) * 4);
        const binnen = Math.hypot(((x + 0.5) * 4 - vak - 0.5) * 50, y * 100) < 20;
        return binnen ? [ROOD, GEEL, BLAUW, PAARS][vak]! : WIT;
      })),
    herhaling: { breed: 200, hoog: 100, verspringt: false },
  },
  {
    naam: 'fijne lijntjes',
    beeld: () =>
      teken(600, 600, herhaal(290, 290, false, (x, y) => {
        const r = Math.hypot(x, y);
        return Math.floor(r * 95 + Math.atan2(y, x) * 4) % 2 ? ZWART : WIT;
      })),
    herhaling: { breed: 290, hoog: 290, verspringt: false },
  },
  {
    naam: 'losse bloem',
    beeld: () => teken(400, 400, (x, y) => bloem(x / 400 - 0.5, y / 400 - 0.5, ROOD, GEEL, WIT)),
    herhaling: null,
  },
  {
    naam: 'losse streepjes door elkaar',
    beeld: () => teken(400, 400, (x, y) => (ruis(x / 23, y / 31) > 0.5 ? BLAUW : MINT)),
    herhaling: null,
  },
];

export const patroon = (naam: string): Testpatroon => PATRONEN.find((p) => p.naam === naam)!;
