import { plek } from './tegel';

/** Het motief als kleurnummers per punt. */
export type Nummertegel = Readonly<{
  breedte: number;
  hoogte: number;
  verspringt: boolean;
  spiegel: boolean;
  nummers: Uint8Array;
  aantalKleuren: number;
}>;

/** Vakjes[rij][steek] met een kleurnummer. Rij 0 is boven, steek 0 is links. */
export type Vakjes = number[][];

const SCHUIF = 8; // zoveel plekken om het raster te leggen, per kant
// Een dunne lijn telt zwaarder mee dan een vlak, anders verdwijnt hij tussen twee vakjes.
const DUN_EXTRA = 2.2;

/** Verdeelt het motief in vakjes en geeft elk vakje de kleur die er het meest in zit. */
export function verdeelInVakjes(t: Nummertegel, steken: number, rijen: number): Vakjes {
  const dun = dunneDelen(t, t.breedte / steken);
  // Leg het raster zo dat er zo min mogelijk vakjes half de ene en half de andere kleur zijn.
  let [minst, besteY, besteX] = [Infinity, 0, 0];
  for (let sy = 0; sy < SCHUIF; sy++)
    for (let sx = 0; sx < (t.spiegel ? 1 : SCHUIF); sx++) {
      let twijfel = 0;
      for (const vak of dekking(t, steken, rijen, sy / SCHUIF, sx / SCHUIF, dun, 4)) twijfel += (1 - Math.max(...vak)) ** 2;
      if (twijfel < minst - 1e-9) [minst, besteY, besteX] = [twijfel, sy, sx];
    }
  const deel = dekking(t, steken, rijen, besteY / SCHUIF, besteX / SCHUIF, dun, 8);
  return Array.from({ length: rijen }, (_, r) => Array.from({ length: steken }, (_, s) => grootste(deel[r * steken + s]!)));
}

const grootste = (v: readonly number[]) => v.indexOf(Math.max(...v));

/** Per vakje het deel van elke kleur, gemeten op `fijn` bij `fijn` punten. Bij spiegelbeeld ligt de spiegelas midden op steek 0. */
function dekking(t: Nummertegel, steken: number, rijen: number, schuifY: number, schuifX: number, dun: Uint8Array, fijn: number): number[][] {
  const uit = Array.from({ length: steken * rijen }, () => new Array<number>(t.aantalKleuren).fill(0));
  const begin = t.spiegel ? -0.5 : 0;
  for (let r = 0; r < rijen; r++)
    for (let s = 0; s < steken; s++) {
      const vak = uit[r * steken + s]!;
      let som = 0;
      for (let i = 0; i < fijn; i++)
        for (let j = 0; j < fijn; j++) {
          const y = Math.floor(((r + (i + 0.5) / fijn + schuifY) / rijen) * t.hoogte);
          const x = Math.floor(((s + begin + (j + 0.5) / fijn + schuifX) / steken) * t.breedte);
          const p = plek(t, y, x);
          const g = dun[p] ? DUN_EXTRA : 1;
          vak[t.nummers[p]!]! += g;
          som += g;
        }
      for (let k = 0; k < vak.length; k++) vak[k]! /= som;
    }
  if (t.spiegel)
    for (let r = 0; r < rijen; r++)
      for (let s = 0; s <= steken / 2; s++) {
        const a = uit[r * steken + s]!;
        const b = uit[r * steken + ((steken - s) % steken)]!;
        for (let k = 0; k < a.length; k++) a[k] = b[k] = (a[k]! + b[k]!) / 2;
      }
  return uit;
}

/** 1 waar een lijn of spleet smaller is dan een vakje: die zou anders zomaar kunnen verdwijnen. */
function dunneDelen(t: Nummertegel, vakmaat: number): Uint8Array {
  const { breedte: B, hoogte: H } = t;
  const r = Math.floor(vakmaat * 0.47);
  const uit = new Uint8Array(B * H).fill(1);
  for (let k = 0; k < t.aantalKleuren; k++) {
    // Dik is alles waar een vierkant van een vakje groot binnen de kleur past.
    const kleur = Uint8Array.from(t.nummers, (n) => (n === k ? 1 : 0));
    const kern = venster(t, venster(t, kleur, r, 'x', Math.min), r, 'y', Math.min);
    const dik = venster(t, venster(t, kern, r, 'x', Math.max), r, 'y', Math.max);
    for (let i = 0; i < uit.length; i++) if (kleur[i] && dik[i]) uit[i] = 0;
  }
  return uit;
}

function venster(t: Nummertegel, bron: Uint8Array, r: number, as: 'x' | 'y', kies: (a: number, b: number) => number): Uint8Array {
  const uit = new Uint8Array(bron.length);
  for (let y = 0; y < t.hoogte; y++)
    for (let x = 0; x < t.breedte; x++) {
      let v = bron[y * t.breedte + x]!;
      for (let d = -r; d <= r; d++) v = kies(v, bron[as === 'x' ? plek(t, y, x + d) : plek(t, y + d, x)]!);
      uit[y * t.breedte + x] = v;
    }
  return uit;
}

/**
 * Schuift het motief zo dat de naad tussen twee motieven zo veel mogelijk door de achtergrond loopt.
 * Dan staat een bloem heel in het telpatroon en niet in twee helften. Een spiegelas blijft op zijn plek of schuift een half motief.
 */
export function zetNaadInAchtergrond(t: Nummertegel): { tegel: Nummertegel; dx: number; dy: number } {
  const { breedte: B, hoogte: H } = t;
  const aantal = new Array<number>(t.aantalKleuren).fill(0);
  t.nummers.forEach((n) => aantal[n]!++);
  const grond = grootste(aantal);
  const voor = (y: number, x: number) => (t.nummers[plek(t, y, x)] === grond ? 0 : 1);
  const dy = besteNaad(Array.from({ length: H }, (_, y) => som(B, (x) => voor(y, x))));
  // Pas daarna opzij: bij verspringen ligt wat er onderaan bij komt een half motief opzij.
  const kolommen = Array.from({ length: B }, (_, x) => som(H, (y) => voor(y + dy, x)));
  const dx = t.spiegel ? (kolommen[Math.floor(B / 2)]! < kolommen[0]! ? Math.floor(B / 2) : 0) : besteNaad(kolommen);
  const nummers = Uint8Array.from(t.nummers, (_, i) => t.nummers[plek(t, Math.floor(i / B) + dy, (i % B) + dx)]!);
  return { tegel: { ...t, nummers }, dx, dy };
}

const som = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i)).reduce((a, b) => a + b, 0);

/** Het midden van het langste stuk (rondlopend) met de minste voorgrond. */
function besteNaad(voorgrond: readonly number[]): number {
  const n = voorgrond.length;
  const min = Math.min(...voorgrond);
  let [langst, plaats] = [0, 0];
  for (let i = 0; i < n; i++) {
    if (voorgrond[i] !== min || (voorgrond[(i + n - 1) % n] === min && i > 0)) continue;
    let lengte = 1;
    while (lengte < n && voorgrond[(i + lengte) % n] === min) lengte++;
    if (lengte > langst) [langst, plaats] = [lengte, (i + (lengte >> 1)) % n];
  }
  return langst === n ? 0 : plaats;
}

/** Het hele motief: bij verspringen twee lagen, de onderste een half motief opzij. */
export const heelMotief = (vakjes: Vakjes, verspringt: boolean): Vakjes =>
  verspringt ? [...vakjes, ...vakjes.map((rij) => rij.map((_, s) => rij[(s + rij.length / 2) % rij.length]!))] : vakjes;
