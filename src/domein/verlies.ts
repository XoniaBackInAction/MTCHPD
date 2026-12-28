import { plek } from './tegel';
import type { Nummertegel, Vakjes } from './vakjes';

/**
 * Welk deel van het motief raakt kwijt in de vakjes, van 0 tot 1. Een punt is kwijt als zijn kleur
 * in de vakjes nergens dichtbij terugkomt. De schuif zoekt eerst hoe de vakjes het best over het plaatje passen.
 */
export function verlies(t: Nummertegel, vakjes: Vakjes): number {
  const H = vakjes.length;
  const B = vakjes[0]!.length;
  const fijn = new Uint8Array(t.breedte * t.hoogte);
  let minst = 1;
  const vakX = t.breedte / B;
  const vakY = t.hoogte / H;
  for (let sy = 0; sy < 1; sy += 0.25)
    for (let sx = 0; sx < 1; sx += 0.25) {
      for (let y = 0; y < t.hoogte; y++)
        for (let x = 0; x < t.breedte; x++) {
          const r = Math.floor(y / vakY - sy);
          const laag = Math.floor(r / H);
          const s = Math.floor(x / vakX - sx + (t.verspringt && laag % 2 !== 0 ? B / 2 : 0));
          fijn[y * t.breedte + x] = vakjes[r - laag * H]![((s % B) + B) % B]!;
        }
      minst = Math.min(minst, kwijt(t, fijn));
    }
  return minst;
}

// Dichtbij is binnen ruim een halve steek van een motief van 45 breed.
function kwijt(t: Nummertegel, fijn: Uint8Array): number {
  const r = (0.6 * t.breedte) / 45;
  const richtingen = Array.from({ length: 12 }, (_, i) => [Math.round(r * Math.sin((i * Math.PI) / 6)), Math.round(r * Math.cos((i * Math.PI) / 6))]);
  let weg = 0;
  let n = 0;
  for (let y = 0; y < t.hoogte; y += 2)
    for (let x = 0; x < t.breedte; x += 2) {
      const kleur = t.nummers[y * t.breedte + x]!;
      n++;
      if (fijn[y * t.breedte + x] === kleur) continue;
      if (!richtingen.some(([dy, dx]) => fijn[plek(t, y + dy!, x + dx!)] === kleur)) weg++;
    }
  return weg / n;
}
