import type { Beeld } from './beeld';
import type { Herhaling } from './herhaling';

/** Eén motief, gemiddeld over alle exemplaren in het plaatje. Sluit aan alle kanten op zichzelf aan. */
export type Tegel = Readonly<{
  breedte: number;
  /** Hoogte van één laag. */
  hoogte: number;
  verspringt: boolean;
  /** Links en rechts zijn spiegelbeeld. De spiegelas ligt dan op kolom 0. */
  spiegel: boolean;
  rgb: Float32Array;
}>;

const TEGELBREEDTE = 360;

/** Legt alle exemplaren van het motief over elkaar. Vlekjes en ruis vallen zo weg. */
export function maakTegel(plaatje: Beeld, h: Herhaling, breedte = TEGELBREEDTE): Tegel {
  const hoogte = Math.max(2, Math.round((breedte * h.hoog) / h.breed));
  const rgb = new Float32Array(breedte * hoogte * 3);
  const maxX = plaatje.breedte - 1;
  const maxY = plaatje.hoogte - 1;
  const lagen = Math.ceil(plaatje.hoogte / h.hoog);
  const kolommen = Math.ceil(plaatje.breedte / h.breed);
  for (let ty = 0; ty < hoogte; ty++) {
    for (let tx = 0; tx < breedte; tx++) {
      let n = 0;
      const o = (ty * breedte + tx) * 3;
      for (let laag = 0; laag < lagen; laag++) {
        const y = ((ty + 0.5) / hoogte + laag) * h.hoog - 0.5;
        if (y < 0 || y > maxY) continue;
        for (let kolom = -1; kolom < kolommen; kolom++) {
          const x = ((tx + 0.5) / breedte + kolom + (h.verspringt ? 0.5 * (laag % 2) : 0)) * h.breed - 0.5;
          if (x < 0 || x > maxX) continue;
          const x0 = Math.min(Math.floor(x), maxX - 1), y0 = Math.min(Math.floor(y), maxY - 1);
          const fx = x - x0, fy = y - y0;
          const i = (y0 * plaatje.breedte + x0) * 3;
          const j = i + plaatje.breedte * 3;
          for (let k = 0; k < 3; k++) {
            const boven = plaatje.rgb[i + k]! * (1 - fx) + plaatje.rgb[i + 3 + k]! * fx;
            const onder = plaatje.rgb[j + k]! * (1 - fx) + plaatje.rgb[j + 3 + k]! * fx;
            rgb[o + k]! += boven * (1 - fy) + onder * fy;
          }
          n++;
        }
      }
      if (n) for (let k = 0; k < 3; k++) rgb[o + k]! /= n;
    }
  }
  return { breedte, hoogte, verspringt: h.verspringt, spiegel: false, rgb };
}

/** Is het motief links en rechts (bijna) spiegelbeeld, dan wordt het dat precies, met de spiegelas op kolom 0. */
export function maakSpiegelbeeldig(tegel: Tegel): Tegel {
  const { breedte: B, hoogte: H, rgb } = tegel;
  let gem = [0, 0, 0];
  for (let i = 0; i < rgb.length; i++) gem[i % 3]! += rgb[i]!;
  gem = gem.map((g) => g / (B * H));
  let eigen = 0;
  for (let i = 0; i < rgb.length; i++) eigen += (rgb[i]! - gem[i % 3]!) ** 2;
  // Voor elke som van twee kolommen: hoe goed lijkt kolom x op kolom (som - x)?
  let beste = -Infinity;
  let som = 0;
  for (let s = 0; s < B; s++) {
    let c = 0;
    for (let y = 0; y < H; y += 4)
      for (let x = 0; x < B; x++) {
        const i = (y * B + x) * 3;
        const j = (y * B + ((s - x + B) % B)) * 3;
        for (let k = 0; k < 3; k++) c += (rgb[i + k]! - gem[k]!) * (rgb[j + k]! - gem[k]!);
      }
    if (c > beste + 1e-6 * eigen) { beste = c; som = s; }
  }
  if (beste * 4 < 0.96 * eigen) return tegel;
  const uit = new Float32Array(rgb.length);
  const as = som >> 1;
  const rest = som - 2 * as;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < B; x++) {
      const i = (y * B + ((as + x) % B)) * 3;
      const j = (y * B + ((as + rest - x + B) % B)) * 3;
      for (let k = 0; k < 3; k++) uit[(y * B + x) * 3 + k] = (rgb[i + k]! + rgb[j + k]!) / 2;
    }
  return { ...tegel, spiegel: true, rgb: uit };
}

/** Plek in de tegel, ook erbuiten: een laag hoger of lager ligt bij verspringen een half motief opzij. */
export function plek(t: { breedte: number; hoogte: number; verspringt: boolean }, y: number, x: number): number {
  const laag = Math.floor(y / t.hoogte);
  const opzij = t.verspringt && laag % 2 !== 0 ? t.breedte / 2 : 0;
  const kolom = (((x + opzij) % t.breedte) + t.breedte) % t.breedte;
  return (y - laag * t.hoogte) * t.breedte + kolom;
}
