import type { Vakjes } from './vakjes';

export type Steek = 'vaste' | 'stokje' | 'negatief' | 'losse';

/** Een rij in haakvolgorde: rij 1 is onderaan en steken[0] is de eerste steek, rechts. */
export type Telrij = Readonly<{
  nummer: number;
  /** De kleuren waarmee je deze rij haakt. Null bij tapestry, want daar staan ze al in de vakjes zelf. */
  kleuren: readonly number[] | null;
  /** Per steek de kleur die je straks in het werk ziet, de kleur waarmee je hem haakt, en welke steek het is. */
  steken: readonly Readonly<{ kleur: number; draad: number; soort: Steek }>[];
}>;

/** De rijen die je herhaalt om nog een motief erbovenop te haken. */
export type Telpatroon = Readonly<{ rijen: readonly Telrij[]; herhaalVan: number; herhaalTot: number }>;

/** Tapestry: elk vakje is een vaste in zijn eigen kleur. `motief` heeft de bovenste rij eerst. */
export function maakTapestry(motief: Vakjes): Telpatroon {
  const rijen = [...motief].reverse().map((rij, r) => ({
    nummer: r + 1,
    kleuren: null,
    steken: [...rij].reverse().map((kleur) => ({ kleur, draad: kleur, soort: 'vaste' as const })),
  }));
  return { rijen, herhaalVan: 1, herhaalTot: rijen.length };
}

/** Hoeveel steken een draad hoogstens achter elkaar ongebruikt meeloopt. Het motief sluit links en rechts op zichzelf aan. */
export function langsteMeeloop({ rijen }: Telpatroon): number {
  let langst = 0;
  for (const { steken } of rijen) {
    const rij = [...steken, ...steken].map((s) => s.draad);
    for (const kleur of new Set(rij)) {
      let n = 0;
      for (const k of rij) {
        n = k === kleur ? 0 : n + 1;
        langst = Math.max(langst, Math.min(n, steken.length));
      }
    }
  }
  return langst;
}
