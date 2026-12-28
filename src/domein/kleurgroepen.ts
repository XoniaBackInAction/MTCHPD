import { KLEURLETTERS, PALET, type Paletkleur } from './kleuren';
import type { Tegel } from './tegel';
import type { Nummertegel } from './vakjes';

export type Lab = readonly [number, number, number];

/** Een kleur zoals het oog verschil ziet (CIELAB): de afstand tussen twee punten is hoe verschillend ze lijken. */
export function naarLab(r: number, g: number, b: number): Lab {
  const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export const afstand = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

type Groep = { lab: Lab; aantal: number };

// Kleuren die minder verschillen, tellen als dezelfde kleur (schaduw, ruis).
const ZELFDE_KLEUR = 20;
// Een kleur die minder dan dit deel van het motief is, telt niet mee.
const MIN_DEEL = 0.012;

const labsVan = (tegel: Tegel): Lab[] =>
  Array.from({ length: tegel.breedte * tegel.hoogte }, (_, i) => naarLab(tegel.rgb[i * 3]!, tegel.rgb[i * 3 + 1]!, tegel.rgb[i * 3 + 2]!));

/** Zoekt de kleuren van het motief: hooguit zes, de grootste eerst. */
export function zoekKleuren(tegel: Tegel): Lab[] {
  const labs = labsVan(tegel);
  const n = labs.length;

  // Randen tussen twee kleuren zijn mengkleuren. Tel daarom eerst alleen de effen punten.
  const effen = labs.map((l, i) => {
    const x = i % tegel.breedte;
    const y = (i - x) / tegel.breedte;
    return [[0, 2], [2, 0], [0, -2], [-2, 0]].every(([dy, dx]) => {
      const px = (x + dx! + tegel.breedte) % tegel.breedte;
      const py = (y + dy! + tegel.hoogte) % tegel.hoogte;
      return afstand(l, labs[py * tegel.breedte + px]!) < 8;
    });
  });
  const genoegEffen = effen.filter(Boolean).length > n * 0.2;

  const bakjes = new Map<string, Groep>();
  labs.forEach((l, i) => {
    if (genoegEffen && !effen[i]) return;
    voegToe(bakjes, l.map((v) => Math.round(v / 6)).join(), l);
  });
  const totaal = [...bakjes.values()].reduce((s, g) => s + g.aantal, 0);
  let groepen = [...bakjes.values()].sort((a, b) => b.aantal - a.aantal).slice(0, 400);
  groepen = voegSamen(groepen, (kleinste) => kleinste < ZELFDE_KLEUR);
  const groot = groepen.filter((g) => g.aantal >= MIN_DEEL * totaal);
  groepen = voegSamen(groot.length ? groot : groepen, () => groepen.length > KLEURLETTERS.length, KLEURLETTERS.length);
  groepen.sort((a, b) => b.aantal - a.aantal);
  return groepen.map((g) => g.lab);
}

/** Geeft elk punt van het motief het nummer van de kleur waar het het meest op lijkt. */
export function nummerKleuren(tegel: Tegel, kleuren: readonly Lab[]): Nummertegel {
  const nummers = Uint8Array.from(labsVan(tegel), (l) => {
    let beste = 0;
    for (let k = 1; k < kleuren.length; k++) if (afstand(l, kleuren[k]!) < afstand(l, kleuren[beste]!)) beste = k;
    return beste;
  });
  const { breedte, hoogte, verspringt, spiegel } = tegel;
  return { breedte, hoogte, verspringt, spiegel, nummers, aantalKleuren: kleuren.length };
}

function voegToe(bakjes: Map<string, Groep>, sleutel: string, lab: Lab) {
  const g = bakjes.get(sleutel);
  if (!g) bakjes.set(sleutel, { lab, aantal: 1 });
  else Object.assign(g, meng(g, { lab, aantal: 1 }));
}

function meng(a: Groep, b: Groep): Groep {
  const aantal = a.aantal + b.aantal;
  const deel = b.aantal / aantal;
  return { aantal, lab: [0, 1, 2].map((k) => a.lab[k]! * (1 - deel) + b.lab[k]! * deel) as unknown as Lab };
}

/** Voegt steeds de twee groepen samen die het meest op elkaar lijken. */
function voegSamen(groepen: Groep[], doorgaan: (kleinste: number) => boolean, tot = 1): Groep[] {
  const g = [...groepen];
  while (g.length > tot) {
    let [beste, i, j] = [Infinity, 0, 0];
    for (let a = 0; a < g.length; a++)
      for (let b = a + 1; b < g.length; b++) {
        const d = afstand(g[a]!.lab, g[b]!.lab);
        if (d < beste) [beste, i, j] = [d, a, b];
      }
    if (!doorgaan(beste)) break;
    g[i] = meng(g[i]!, g[j]!);
    g.splice(j, 1);
  }
  return g;
}

const PALETLAB = PALET.map((k) => naarLab(...([1, 3, 5].map((i) => parseInt(k.code.slice(i, i + 2), 16)) as [number, number, number])));

/** Kiest voor elke groep een andere kleur uit de vaste lijst, zo dat het geheel het meest op het plaatje lijkt. */
export function kiesPaletkleuren(groepen: readonly Lab[]): Paletkleur[] {
  let beste: number[] = [];
  let besteSom = Infinity;
  const zoek = (gekozen: number[], som: number) => {
    if (som >= besteSom) return;
    if (gekozen.length === groepen.length) {
      beste = gekozen;
      besteSom = som;
      return;
    }
    PALETLAB.map((p, i) => ({ i, d: afstand(p, groepen[gekozen.length]!) }))
      .filter(({ i }) => !gekozen.includes(i))
      .sort((a, b) => a.d - b.d)
      .forEach(({ i, d }) => zoek([...gekozen, i], som + d));
  };
  zoek([], 0);
  return beste.map((i) => PALET[i]!);
}
