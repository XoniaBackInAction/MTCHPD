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

  const preciesTegel = zetNaadInAchtergrond(nummerKleuren(recht, kleuren));
  const maat = vindVakmaat(preciesTegel);
  if (maat) varianten.push(maakVariant(preciesTegel, maat.steken, maat.rijen, true));

  const tegel = zetNaadInAchtergrond(nummerKleuren(maakSpiegelbeeldig(recht), kleuren));
  for (const steken of BREEDTES) {
    // Een even aantal rijen, zodat het motief ook in twee kleuren om en om past.
    if (steken !== maat?.steken) varianten.push(maakVariant(tegel, steken, 2 * Math.max(1, Math.round((steken * herhaling.hoog) / herhaling.breed / 2)), false));
  }
  return { kader: maakKader(beeld, herhaling), verspringt: herhaling.verspringt, kleuren: kiesPaletkleuren(kleuren), varianten };
}

function maakVariant(tegel: Nummertegel, steken: number, rijen: number, precies: boolean): Variant {
  const vakjes = verdeelInVakjes(tegel, steken, rijen);
  return { steken, rijen, precies, tegel, vakjes, verlies: precies ? 0 : verlies(tegel, vakjes) };
}

// Het kader staat om een heel motief, zo dicht mogelijk bij het midden.
function maakKader(beeld: Beeld, { breed, hoog }: Herhaling): Kader {
  const midden = (heel: number, deel: number) => (Math.max(0, Math.floor((Math.floor(heel / deel + 0.03) - 1) / 2)) * deel) / heel;
  return {
    links: midden(beeld.breedte, breed),
    boven: midden(beeld.hoogte, hoog),
    breed: breed / beeld.breedte,
    hoog: hoog / beeld.hoogte,
  };
}
