import { VERHOUDING } from './mozaiek';
import type { Steek, Telpatroon } from './telpatroon';

// Gemeten door Sonia op proeflapjes: acryl met haaknaald 3 mm. Alles in meters per steek.
const VASTE = 0.5 / 12;
const MEELOPEN = 0.07 / 12;
const OPZETSTEEK = (0.5 + 0.29) / 12;
/** Aan het begin en het eind van een rij blijft per draad 15 cm hangen. */
const DRAADEINDEN = 0.3;
const EXTRA = 1.1;
const STOKJE = 0.85 / 12;
// Niet gemeten maar geschat: de negatieve steek is wat langer dan een stokje, een losse is ongeveer een halve vaste.
const NEGATIEF = 1 / 12;
const LOSSE = 0.25 / 12;
/** Bij inset loopt de draad aan de zijkant mee omhoog, ongeveer 2 cm per rij. */
const OMHOOG = 0.02;

const STEEK_BREED = 7 / 12; // cm
const RIJ_HOOG = 0.55; // cm: 10 rijen vasten zijn 5,5 cm
const RIJ_HOOG_OVERLAY = 9.5 / 15; // cm: 15 rijen overlay zijn 9,5 cm

export type Garen = Readonly<{
  /** Meters per kleurnummer, met 10% extra en naar boven afgerond. */
  meters: ReadonlyMap<number, number>;
  opzetkleur: number;
  steken: number;
  rijen: number;
  breedCm: number;
  hoogCm: number;
}>;

/** Rondt naar boven af: kleine lapjes op 1 meter, grotere op 5 meter. */
const afronden = (m: number) => (m <= 20 ? Math.ceil(m) : Math.ceil(m / 5) * 5);

/** Schat het garen voor tapestry, `breed` motieven naast elkaar en `rijen` rijen hoog, plus een opzetrij in de meest gebruikte kleur. */
export function schatTapestry(patroon: Telpatroon, breed: number, rijen: number): Garen {
  const meters = new Map<number, number>();
  const tel = (kleur: number, m: number) => meters.set(kleur, (meters.get(kleur) ?? 0) + m);
  const steken = patroon.rijen[0]!.steken.length * breed;
  for (let r = 0; r < rijen; r++) {
    const rij = patroon.rijen[r % patroon.rijen.length]!.steken;
    for (const kleur of new Set(rij.map((s) => s.kleur))) {
      const eigen = rij.filter((s) => s.kleur === kleur).length * breed;
      tel(kleur, eigen * VASTE + (steken - eigen) * MEELOPEN + DRAADEINDEN);
    }
  }
  const opzetkleur = [...meters].sort((a, b) => b[1] - a[1])[0]![0];
  tel(opzetkleur, steken * OPZETSTEEK + DRAADEINDEN);
  return {
    meters: metExtra(meters),
    opzetkleur,
    steken,
    rijen,
    breedCm: Math.round(steken * STEEK_BREED),
    hoogCm: Math.round((rijen + 1) * RIJ_HOOG),
  };
}

const metExtra = (meters: ReadonlyMap<number, number>) =>
  new Map([...meters].sort((a, b) => a[0] - b[0]).map(([kleur, m]) => [kleur, afronden(m * EXTRA)]));

/**
 * Schat het garen voor overlay en inset. Rij 1 en 2 haak je één keer, het motief herhaal je en je eindigt met een
 * slotrij. `rijen` is het aantal rijen van het motief zelf. Aan elke kant komt een kantsteek.
 */
export function schatMozaiek({ rijen: patroonrijen, herhaalVan, herhaalTot }: Telpatroon, breed: number, rijen: number, inset: boolean): Garen {
  const meters = new Map<number, number>();
  const n = herhaalTot - herhaalVan + 1;
  const begin = herhaalVan - 1;
  const steken = patroonrijen[0]!.steken.length * breed + 2;
  const totaal = begin + rijen + 1;
  for (let r = 0; r < totaal; r++) {
    const rij = patroonrijen[r < begin ? r : begin + ((r - begin) % n)]!;
    // Elke kleur in de rij: zijn eigen steken, en over de steken van de andere kleuren loopt hij mee.
    for (const kleur of rij.kleuren!) {
      const kant = kleur === rij.kleuren![0] ? 2 : 0; // de kantsteken
      const aantal = (soort: Steek) => rij.steken.filter((s) => s.soort === soort && s.draad === kleur).length * breed;
      const lossen = aantal('losse');
      const eigen = rij.steken.filter((s) => s.draad === kleur).length * breed + kant;
      const vasten = eigen - aantal('stokje') - aantal('negatief') - lossen;
      let m = aantal('stokje') * STOKJE + aantal('negatief') * NEGATIEF + vasten * VASTE + lossen * LOSSE + (steken - eigen) * MEELOPEN;
      // Bij inset is elke rij heen en terug: terug een vaste op elke steek en lossen boven de lossen.
      m += inset ? (eigen - lossen) * VASTE + lossen * LOSSE + (steken - eigen) * MEELOPEN + OMHOOG : DRAADEINDEN;
      meters.set(kleur, (meters.get(kleur) ?? 0) + m);
    }
  }
  if (inset) for (const [kleur, m] of meters) meters.set(kleur, m + DRAADEINDEN);
  return {
    meters: metExtra(meters),
    opzetkleur: patroonrijen[0]!.kleuren![0]!,
    steken,
    rijen: totaal,
    breedCm: Math.round(steken * STEEK_BREED),
    hoogCm: Math.round(totaal * (inset ? VERHOUDING.inset * STEEK_BREED : RIJ_HOOG_OVERLAY)),
  };
}
