import type { Telpatroon } from './telpatroon';

// Gemeten door Sonia op proeflapjes: acryl met haaknaald 3 mm. Alles in meters per steek.
const VASTE = 0.5 / 12;
const MEELOPEN = 0.07 / 12;
const OPZETSTEEK = (0.5 + 0.29) / 12;
/** Aan het begin en het eind van een rij blijft per draad 15 cm hangen. */
const DRAADEINDEN = 0.3;
const EXTRA = 1.1;

const STEEK_BREED = 7 / 12; // cm
// Een rij vasten is 5,5 cm gedeeld door 7 of 8 rijen hoog: de opzetrij telde wel of niet mee.
const RIJ_HOOG = [5.5 / 8, 5.5 / 7] as const; // cm

export type Garen = Readonly<{
  /** Meters per kleurnummer, met 10% extra en naar boven afgerond. */
  meters: ReadonlyMap<number, number>;
  opzetkleur: number;
  breedCm: number;
  hoogCm: readonly [number, number];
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
    meters: new Map([...meters].sort((a, b) => a[0] - b[0]).map(([kleur, m]) => [kleur, afronden(m * EXTRA)])),
    opzetkleur,
    breedCm: Math.round(steken * STEEK_BREED),
    hoogCm: [Math.round((rijen + 1) * RIJ_HOOG[0]), Math.round((rijen + 1) * RIJ_HOOG[1])],
  };
}
