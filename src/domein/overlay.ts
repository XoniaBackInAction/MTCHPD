import type { Vakjes } from './vakjes';

/** Welke van de twee groepen kleuren een rij gebruikt, geteld vanaf boven. Bij overlay wisselt de groep elke rij. */
export const rijgroep = (rij: number, fase: 0 | 1): 0 | 1 => ((rij + fase) % 2) as 0 | 1;

/**
 * De kleuren zijn verdeeld in twee groepen: per kleur 0 of 1. De rijen gebruiken om en om de ene en de andere groep.
 * Bij twee kleuren is dat gewoon om en om een kleur. Bij drie lopen er in de ene soort rijen twee kleuren mee.
 */
export type Groepen = readonly (0 | 1)[];

/**
 * Hoe vaak het motief niet te haken is. Een kleur uit de andere groep komt van een stokje uit de rij erboven. Daar moet
 * dus dezelfde kleur staan, en geen ander stokje. De onderste rij sluit aan op de bovenste.
 */
export function botsingen(vakjes: Vakjes, fase: 0 | 1, groepen: Groepen = [0, 1]): number {
  const H = vakjes.length;
  let n = 0;
  vakjes.forEach((rij, r) =>
    rij.forEach((kleur, s) => {
      if (groepen[kleur] !== rijgroep(r, fase) && vakjes[(r + H - 1) % H]![s] !== kleur) n++;
    }),
  );
  return n;
}

export type Zoekvraag = Readonly<{
  /** Het gewenste motief in kleurnummers vanaf 0. Het hele motief, dus twee lagen bij verspringen. */
  doel: Vakjes;
  groepen?: Groepen;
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
 * Zoekt het haakbare motief dat het meest op het doel lijkt. Geeft steeds een vakje een andere kleur en houdt dat als het beter past;
 * in het begin mag het ook even slechter, zodat het niet vastloopt. Geeft null als er botsingen overblijven.
 */
export function zoekHaakbaar({ doel, groepen = [0, 1], fase, verspringt, spiegel, rijhoogte = 1, stappen, zaad = 0 }: Zoekvraag): { verschil: number; vakjes: Vakjes } | null {
  const H = doel.length;
  const B = doel[0]!.length;
  if (H % 2 || (verspringt && (H % 4 || B % 2))) throw new Error('Overlay heeft een even aantal rijen nodig');
  const kern = maakKern(rijhoogte);
  const kans = dobbelsteen(zaad);
  const K = groepen.length;
  const d = Int8Array.from(doel.flat());
  const t = Int8Array.from(d);
  const c = Int8Array.from({ length: H }, (_, r) => rijgroep(r, fase));

  // Vakjes die samen omklappen: het spiegelbeeld en dezelfde plek in de andere laag.
  const plekkenVan = new Int32Array(H * B).fill(-1);
  const plekken: number[][] = [];
  for (let r = 0; r < H; r++)
    for (let s = 0; s < B; s++) {
      if (plekkenVan[r * B + s]! >= 0) continue;
      let g: [number, number][] = [[r, s]];
      if (spiegel) g = [...g, ...g.map(([a, b]) => [a, (B - b) % B] as [number, number])];
      if (verspringt) g = [...g, ...g.map(([a, b]) => [(a + H / 2) % H, (b + B / 2) % B] as [number, number])];
      const uniek = [...new Set(g.map(([a, b]) => a * B + b))];
      uniek.forEach((p) => (plekkenVan[p] = plekken.length));
      plekken.push(uniek);
    }

  // Buren van elk vakje in het venster, met rondlopen.
  const buren = new Int32Array(H * B * M * M);
  for (let r = 0; r < H; r++)
    for (let s = 0; s < B; s++)
      for (let i = 0; i < M * M; i++)
        buren[(r * B + s) * M * M + i] = ((r + Math.floor(i / M) - R + H) % H) * B + ((s + (i % M) - R + B) % B);
  // Per kleur het wazige verschil met het doel. Bij twee kleuren is het ene het omgekeerde van het andere, dus is één genoeg.
  const verschillen = Array.from({ length: K }, () => new Float64Array(H * B));
  const eerste = K === 2 ? 1 : 0;
  const gewicht = K === 2 ? 1 : 0.5;

  const midden = kern[(M * M - 1) / 2]!;
  const kruis = (p: number) => groepen[t[p]!] !== c[(p / B) | 0];
  const boven = (p: number) => (p < B ? p + (H - 1) * B : p - B);
  const onder = (p: number) => (p >= (H - 1) * B ? p - (H - 1) * B : p + B);
  const fout = (p: number) => (kruis(p) && t[boven(p)] !== t[p] ? 1 : 0);
  const links = (p: number) => (p % B ? p - 1 : p + B - 1);
  const rechts = (p: number) => ((p + 1) % B ? p + 1 : p - B + 1);
  const los = (p: number, q: number) => t[p] !== t[q] && d[p] === d[q];
  const tand = (p: number) => (los(p, links(p)) && los(p, rechts(p)) ? KARTEL : 0);
  const tanden = (p: number) => tand(links(p)) + tand(p) + tand(rechts(p));
  /** Geeft een plek een andere kleur en zegt hoeveel slechter het motief daarvan wordt. */
  const kleurIn = (p: number, nieuw: number): number => {
    const oud = t[p]!;
    if (oud === nieuw) return 0;
    const voor = fout(p) + fout(onder(p));
    let verschil = -tanden(p);
    for (let k = eerste; k < K; k++) {
      const stap = (k === nieuw ? 1 : 0) - (k === oud ? 1 : 0);
      if (!stap) continue;
      const f = verschillen[k]!;
      verschil += gewicht * (2 * stap * f[p]! + midden);
      for (let i = 0; i < M * M; i++) f[buren[p * M * M + i]!]! += kern[i]! * stap;
    }
    t[p] = nieuw;
    return verschil + STRAF * (fout(p) + fout(onder(p)) - voor) + tanden(p);
  };
  const anders = (p: number) => (t[p]! + 1 + Math.floor(kans() * (K - 1))) % K;

  const beurten = stappen ?? Math.min(500_000, 400 * plekken.length);
  const gedaan: [plek: number, oud: number][] = [];
  const probeer = (groep: readonly number[], nieuw: number | null): number => {
    let verschil = 0;
    for (const p of groep) {
      gedaan.push([p, t[p]!]);
      verschil += kleurIn(p, nieuw ?? 1 - t[p]!);
    }
    return verschil;
  };
  for (let stap = 0; stap < beurten; stap++) {
    const warmte = 0.3 * (0.004 / 0.3) ** (stap / beurten);
    const een = plekken[Math.floor(kans() * plekken.length)]!;
    const nieuw = K === 2 ? null : anders(een[0]!);
    gedaan.length = 0;
    let verschil = probeer(een, nieuw);
    if (kans() < 0.5) verschil += probeer(plekken[plekkenVan[onder(een[0]!)]!]!, nieuw); // ook twee boven elkaar tegelijk
    if (verschil > 0 && kans() >= Math.exp(-verschil / warmte)) for (let i = gedaan.length - 1; i >= 0; i--) kleurIn(...gedaan[i]!);
  }

  const vakjes = Array.from({ length: H }, (_, r) => Array.from(t.subarray(r * B, (r + 1) * B)));
  if (botsingen(vakjes, fase, groepen)) return null;
  let verschil = 0;
  for (let k = eerste; k < K; k++) verschillen[k]!.forEach((v, p) => (verschil += gewicht * v * ((t[p] === k ? 1 : 0) - (d[p] === k ? 1 : 0))));
  return { verschil, vakjes };
}
