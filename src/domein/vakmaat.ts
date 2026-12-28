import { MAX_BREEDTE, MAX_HOOGTE, MIN_STEKEN } from './raster';
import { plek } from './tegel';
import type { Nummertegel } from './vakjes';

/** Bestaat het plaatje al uit vakjes? Dan het aantal vakjes van één motief, anders null. */
export function vindVakmaat(tegel: Nummertegel): { steken: number; rijen: number } | null {
  const steken = kleinsteVerdeling(randen(tegel, 'x'), MIN_STEKEN, MAX_BREEDTE, tegel.verspringt ? 2 : 1);
  if (!steken) return null;
  const vak = tegel.breedte / steken;
  // Een vakje is ongeveer vierkant, dus het aantal rijen ligt vast op één of twee na.
  const verwacht = tegel.hoogte / vak;
  const rijen = kleinsteVerdeling(randen(tegel, 'y'), Math.max(MIN_STEKEN, Math.ceil(verwacht * 0.9)), Math.min(MAX_HOOGTE, Math.floor(verwacht * 1.1)), 1);
  return rijen ? { steken, rijen } : null;
}

/** Hoe vaak de kleur wisselt tussen elke kolom (of rij) en de volgende. */
function randen(t: Nummertegel, as: 'x' | 'y'): Float64Array {
  const uit = new Float64Array(as === 'x' ? t.breedte : t.hoogte);
  for (let y = 0; y < t.hoogte; y++)
    for (let x = 0; x < t.breedte; x++) {
      const volgende = as === 'x' ? plek(t, y, x + 1) : plek(t, y + 1, x);
      if (t.nummers[plek(t, y, x)] !== t.nummers[volgende]) uit[as === 'x' ? x : y]!++;
    }
  return uit;
}

/** Het kleinste aantal vakjes waarbij bijna alle kleurovergangen op de lijnen tussen de vakjes liggen. */
function kleinsteVerdeling(rand: Float64Array, min: number, max: number, stap: number): number | null {
  const n = rand.length;
  const totaal = rand.reduce((a, b) => a + b, 0);
  if (!totaal) return null;
  for (let aantal = min; aantal <= max; aantal += stap) {
    const vak = n / aantal;
    const speling = Math.min(1.6, vak * 0.17);
    let beste = 0;
    for (let begin = 0; begin < vak; begin += 0.5) {
      let op = 0;
      for (let i = 0; i < n; i++) {
        const d = (((i + 1 - begin) % vak) + vak) % vak;
        if (Math.min(d, vak - d) <= speling) op += rand[i]!;
      }
      beste = Math.max(beste, op / totaal);
    }
    if (beste >= 0.88) return aantal;
  }
  return null;
}
