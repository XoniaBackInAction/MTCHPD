import { vergrootKlein, type Beeld } from './beeld';
import { vindHerhaling, type Herhaling } from './herhaling';
import type { Paletkleur } from './kleuren';
import { kiesPaletkleuren, nummerKleuren, zoekKleuren } from './kleurgroepen';
import { maakSpiegelbeeldig, maakTegel } from './tegel';
import { verdeelInVakjes, zetNaadInAchtergrond, type Nummertegel, type Vakjes } from './vakjes';
import { vindVakmaat } from './vakmaat';
import { verlies } from './verlies';

/** Waar het rapport in het plaatje ligt, als deel van de breedte en hoogte van het plaatje (0 tot 1). */
export type Kader = Readonly<{ links: number; boven: number; breed: number; hoog: number }>;

/** Het motief op één breedte. `precies`: elk vakje van het plaatje is één steek. */
export type Variant = Readonly<{
  steken: number;
  rijen: number;
  precies: boolean;
  vakjes: Vakjes;
  /** Het motief zelf, om de vakjes mee te vergelijken. */
  tegel: Nummertegel;
  /** Welk deel van het motief kwijtraakt in de vakjes, van 0 tot 1. */
  verlies: number;
}>;

export type Uitkomst = Readonly<{
  kader: Kader;
  verspringt: boolean;
  /** Kleur nummer 0 is letter A. */
  kleuren: readonly Paletkleur[];
  varianten: readonly Variant[];
}>;

export const BREEDTES = [30, 44] as const;

/** Leest het rapport uit een plaatje en zet het om in steken. Geeft null als er geen herhaling is. */
export function leesPlaatje(plaatje: Beeld): Uitkomst | null {
  const beeld = vergrootKlein(plaatje, 480);
  const herhaling = vindHerhaling(beeld);
  if (!herhaling) return null;
  const recht = maakTegel(beeld, herhaling);
  const kleuren = zoekKleuren(recht);
  const varianten: Variant[] = [];

  const { tegel: preciesTegel, dx, dy } = zetNaadInAchtergrond(nummerKleuren(recht, kleuren));
  const maat = vindVakmaat(preciesTegel);
  if (maat) varianten.push(maakVariant(preciesTegel, maat.steken, maat.rijen, true));

  const { tegel } = zetNaadInAchtergrond(nummerKleuren(maakSpiegelbeeldig(recht), kleuren));
  for (const steken of BREEDTES) {
    // Een even aantal rijen, zodat het motief ook in twee kleuren om en om past.
    if (steken !== maat?.steken) varianten.push(maakVariant(tegel, steken, 2 * Math.max(1, Math.round((steken * herhaling.hoog) / herhaling.breed / 2)), false));
  }
  return { kader: maakKader(beeld, herhaling, dx / recht.breedte, dy / recht.hoogte), verspringt: herhaling.verspringt, kleuren: kiesPaletkleuren(kleuren), varianten };
}

function maakVariant(tegel: Nummertegel, steken: number, rijen: number, precies: boolean): Variant {
  const vakjes = verdeelInVakjes(tegel, steken, rijen);
  return { steken, rijen, precies, tegel, vakjes, verlies: precies ? 0 : verlies(tegel, vakjes) };
}

// Het kader staat om een heel motief, zo dicht mogelijk bij het midden. dx en dy: waar het motief begint, als deel van het motief.
function maakKader(beeld: Beeld, { breed, hoog, verspringt }: Herhaling, dx: number, dy: number): Kader {
  const B = beeld.breedte / breed;
  const H = beeld.hoogte / hoog;
  let beste = { x: 0, y: 0, afstand: Infinity };
  for (let laag = -1; laag < H; laag++)
    for (let kolom = -1; kolom < B; kolom++) {
      const x = kolom + dx + (verspringt && laag % 2 !== 0 ? 0.5 : 0);
      const y = laag + dy;
      // Wat buiten het plaatje valt, telt zwaar.
      const buiten = Math.max(0, -x) + Math.max(0, -y) + Math.max(0, x + 1 - B) + Math.max(0, y + 1 - H);
      const afstand = Math.hypot(x + 0.5 - B / 2, y + 0.5 - H / 2) + (buiten > 0.03 ? 100 * buiten : 0);
      if (afstand < beste.afstand) beste = { x, y, afstand };
    }
  return { links: Math.max(0, beste.x) / B, boven: Math.max(0, beste.y) / H, breed: 1 / B, hoog: 1 / H };
}
