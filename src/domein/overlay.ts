import type { Vakjes } from './vakjes';

/** De kleur van een rij, geteld vanaf boven. Bij overlay wisselt de kleur elke rij. */
export const rijkleur = (rij: number, fase: 0 | 1): number => (rij + fase) % 2;

/** Hoe vaak een kruisje recht boven een kruisje zou komen. Haakbaar is alleen nul. De onderste rij sluit aan op de bovenste. */
export function botsingen(vakjes: Vakjes, fase: 0 | 1): number {
  const H = vakjes.length;
  let n = 0;
  vakjes.forEach((rij, r) =>
    rij.forEach((kleur, s) => {
      const boven = (r + H - 1) % H;
      if (kleur !== rijkleur(r, fase) && vakjes[boven]![s] !== rijkleur(boven, fase)) n++;
    }),
  );
  return n;
}

export type Zoekvraag = Readonly<{
  /** Per vakje hoeveel van kleur 1 erin zit, van 0 tot 1. Het hele motief, dus twee lagen bij verspringen. */
  doel: readonly (readonly number[])[];
  fase: 0 | 1;
  verspringt: boolean;
  spiegel: boolean;
  /** Hoogte van een rij gedeeld door de breedte van een steek. */
  rijhoogte?: number;
  stappen?: number;
  zaad?: number;
}>;

// Een vast rijtje "willekeurige" getallen, zodat hetzelfde plaatje altijd hetzelfde patroon geeft.
function dobbelsteen(zaad: number): () => number {
  let a = zaad + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const R = 3; // zo ver kijkt de vergelijking om een vakje heen
const M = 2 * R + 1;
const STRAF = 3;
// Een rand die in het plaatje glad is, moet glad blijven. Dit kost elke losse steek die niet in het plaatje zit.
const KARTEL = 0.3;

// Vergelijkt een beetje wazig, zoals je oog het van een afstandje ziet.
const maakKern = (rijhoogte: number): Float64Array => {
  const k = Array.from({ length: M * M }, (_, i) => Math.exp(-(((i % M) - R) ** 2 + ((Math.floor(i / M) - R) * rijhoogte) ** 2) / 0.72));
  const som = k.reduce((a, b) => a + b, 0);
  const max = Math.max(...k) / som;
  return Float64Array.from(k, (v, i) => v / som + (i === (M * M - 1) / 2 ? max : 0));
};

/**
 * Zoekt het haakbare motief dat het meest op het doel lijkt. Klapt steeds een vakje om en houdt dat als het beter past;
 * in het begin mag het ook even slechter, zodat het niet vastloopt. Geeft null als er botsingen overblijven.
 */
export function zoekHaakbaar({ doel, fase, verspringt, spiegel, rijhoogte = 1, stappen, zaad = 0 }: Zoekvraag): { verschil: number; vakjes: Vakjes } | null {
  const H = doel.length;
  const B = doel[0]!.length;
  if (H % 2 || (verspringt && (H % 4 || B % 2))) throw new Error('Overlay heeft een even aantal rijen nodig');
  const kern = maakKern(rijhoogte);
  const kans = dobbelsteen(zaad);
  const d = Float64Array.from(doel.flat(), (v) => Math.min(1, Math.max(0, (v - 0.5) * 1.6 + 0.5)));
  const t = Int8Array.from(d, (v) => (v > 0.5 ? 1 : 0));
  const c = Int8Array.from({ length: H }, (_, r) => rijkleur(r, fase));

  // Vakjes die samen omklappen: het spiegelbeeld en dezelfde plek in de andere laag.
  const groepVan = new Int32Array(H * B).fill(-1);
  const groepen: number[][] = [];
  for (let r = 0; r < H; r++)
    for (let s = 0; s < B; s++) {
      if (groepVan[r * B + s]! >= 0) continue;
      let g: [number, number][] = [[r, s]];
      if (spiegel) g = [...g, ...g.map(([a, b]) => [a, (B - b) % B] as [number, number])];
      if (verspringt) g = [...g, ...g.map(([a, b]) => [(a + H / 2) % H, (b + B / 2) % B] as [number, number])];
      const uniek = [...new Set(g.map(([a, b]) => a * B + b))];
      uniek.forEach((p) => (groepVan[p] = groepen.length));
      groepen.push(uniek);
    }

  // Buren van elk vakje in het venster, met rondlopen.
  const buren = new Int32Array(H * B * M * M);
  for (let r = 0; r < H; r++)
    for (let s = 0; s < B; s++)
      for (let i = 0; i < M * M; i++)
        buren[(r * B + s) * M * M + i] = ((r + Math.floor(i / M) - R + H) % H) * B + ((s + (i % M) - R + B) % B);
  const f = new Float64Array(H * B);
  for (let p = 0; p < H * B; p++)
    for (let i = 0; i < M * M; i++) {
      const q = buren[p * M * M + i]!;
      f[p]! += kern[i]! * (t[q]! - d[q]!);
    }

  const midden = kern[(M * M - 1) / 2]!;
  const kruis = (p: number) => t[p] !== c[(p / B) | 0];
  const boven = (p: number) => (p < B ? p + (H - 1) * B : p - B);
  const onder = (p: number) => (p >= (H - 1) * B ? p - (H - 1) * B : p + B);
  const fout = (p: number) => (kruis(p) && kruis(boven(p)) ? 1 : 0);
  const links = (p: number) => (p % B ? p - 1 : p + B - 1);
  const rechts = (p: number) => ((p + 1) % B ? p + 1 : p - B + 1);
  const los = (p: number, q: number) => t[p] !== t[q] && Math.abs(d[p]! - d[q]!) < 0.5;
  const tand = (p: number) => (los(p, links(p)) && los(p, rechts(p)) ? KARTEL : 0);
  const tanden = (p: number) => tand(links(p)) + tand(p) + tand(rechts(p));
  const klapOm = (groep: number[]): number => {
    let verschil = 0;
    for (const p of groep) {
      const voor = fout(p) + fout(onder(p));
      verschil -= tanden(p);
      const stap = 1 - 2 * t[p]!;
      verschil += 2 * stap * f[p]! + midden;
      t[p] = 1 - t[p]!;
      verschil += STRAF * (fout(p) + fout(onder(p)) - voor);
      verschil += tanden(p);
      for (let i = 0; i < M * M; i++) f[buren[p * M * M + i]!]! += kern[i]! * stap;
    }
    return verschil;
  };

  const beurten = stappen ?? Math.min(500_000, 400 * groepen.length);
  for (let stap = 0; stap < beurten; stap++) {
    const warmte = 0.3 * (0.004 / 0.3) ** (stap / beurten);
    const een = groepen[Math.floor(kans() * groepen.length)]!;
    let verschil = klapOm(een);
    let twee: number[] | null = null;
    if (kans() < 0.5) verschil += klapOm((twee = groepen[groepVan[onder(een[0]!)]!]!)); // ook twee boven elkaar tegelijk
    if (verschil > 0 && kans() >= Math.exp(-verschil / warmte)) {
      klapOm(een);
      if (twee) klapOm(twee);
    }
  }

  const vakjes = Array.from({ length: H }, (_, r) => Array.from(t.subarray(r * B, (r + 1) * B)));
  if (botsingen(vakjes, fase)) return null;
  return { verschil: f.reduce((som, v, p) => som + v * (t[p]! - d[p]!), 0), vakjes };
}
