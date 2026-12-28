import { vergrootKlein, type Beeld } from './beeld';
import { vindHerhaling, type Herhaling } from './herhaling';

/** Waar het rapport in het plaatje ligt, als deel van de breedte en hoogte van het plaatje (0 tot 1). */
export type Kader = Readonly<{ links: number; boven: number; breed: number; hoog: number }>;

export type Uitkomst = Readonly<{ kader: Kader; verspringt: boolean }>;

/** Leest het rapport uit een plaatje. Geeft null als er geen herhaling is. */
export function leesPlaatje(plaatje: Beeld): Uitkomst | null {
  const beeld = vergrootKlein(plaatje, 480);
  const herhaling = vindHerhaling(beeld);
  if (!herhaling) return null;
  return { kader: maakKader(beeld, herhaling), verspringt: herhaling.verspringt };
}

// Het kader staat om een heel motief, zo dicht mogelijk bij het midden.
function maakKader(beeld: Beeld, { breed, hoog }: Herhaling): Kader {
  const midden = (heel: number, deel: number) => (Math.max(0, Math.floor((Math.floor(heel / deel) - 1) / 2)) * deel) / heel;
  return {
    links: midden(beeld.breedte, breed),
    boven: midden(beeld.hoogte, hoog),
    breed: breed / beeld.breedte,
    hoog: hoog / beeld.hoogte,
  };
}
