import type { Variant } from './lezen';
import { botsingen, rijkleur, zoekHaakbaar } from './overlay';
import type { Telpatroon, Telrij } from './telpatroon';
import { heelMotief, verdeelInVakjes, type Vakjes } from './vakjes';
import { verlies } from './verlies';

/** Een motief in twee kleuren dat haakbaar is in overlay en inset. Vakjes zijn 0 en 1, bovenste rij eerst. */
export type Mozaiek = Readonly<{
  vakjes: Vakjes;
  /** Bepaalt met welke kleur de bovenste rij gehaakt wordt. */
  fase: 0 | 1;
  /** Welke kleurnummers van het motief kleur 0 en kleur 1 zijn. */
  kleuren: readonly [number, number];
}>;

export type Mozaiekuitkomst = Readonly<{ mozaiek: Mozaiek; reden: null } | { mozaiek: null; reden: 'kleuren' | 'verschil' | 'lossen' }>;

/**
 * Hoogte van een rij in het telpatroon gedeeld door de breedte van een steek. Elke techniek rekt anders uit, dus elke
 * techniek krijgt een eigen aantal rijen. Overlay is opgemeten; inset (heen en terug) is van een foto afgelezen.
 */
export const VERHOUDING = { overlay: 1.08, inset: 1.8 } as const;

// Boven deze grens herken je het motief niet meer terug (gekeken bij een krullenmotief en een cirkelmotief).
const MAX_VERLIES = 0.05;

/** Zoekt het haakbare motief dat het meest op het plaatje lijkt, in de verhouding van de techniek. */
export function maakMozaiek(variant: Variant, techniek: keyof typeof VERHOUDING): Mozaiekuitkomst {
  const kleuren = [...new Set(variant.vakjes.flat())].sort((a, b) => a - b);
  if (kleuren.length !== 2) return { mozaiek: null, reden: 'kleuren' };
  const paar = [kleuren[0]!, kleuren[1]!] as const;
  const { spiegel, verspringt } = variant.tegel;
  const maakDoel = (vakjes: Vakjes) => {
    const doel = heelMotief(vakjes, verspringt).map((rij) => rij.map((k) => (k === paar[1] ? 1 : 0)));
    // De kleur wisselt elke rij, dus het motief heeft een even aantal rijen nodig. Anders komt het er twee keer in.
    return doel.length % 2 ? [...doel, ...doel] : doel;
  };

  // Overlay is maar een klein beetje langer. Is het motief zo al haakbaar, dan blijft het precies gelijk.
  if (techniek === 'overlay') {
    const doel = maakDoel(variant.vakjes);
    const fase = ([0, 1] as const).find((f) => botsingen(doel, f) === 0);
    if (fase !== undefined) return { mozaiek: { vakjes: doel, fase, kleuren: paar }, reden: null };
  }

  const { tegel, steken } = variant;
  const rijhoogte = VERHOUDING[techniek];
  const rijen = 2 * Math.max(1, Math.round((steken * tegel.hoogte) / tegel.breedte / rijhoogte / 2));
  const doel = maakDoel(verdeelInVakjes(tegel, steken, rijen));
  let beste: { verschil: number; vakjes: Vakjes; fase: 0 | 1 } | null = null;
  for (const fase of [0, 1] as const) {
    const gevonden = zoekHaakbaar({ doel, fase, spiegel, verspringt, rijhoogte });
    if (gevonden && (!beste || gevonden.verschil < beste.verschil)) beste = { ...gevonden, fase };
  }
  if (!beste || kwijt(variant, rijen, beste.vakjes, paar) > MAX_VERLIES) return { mozaiek: null, reden: 'verschil' };
  const mozaiek = { vakjes: beste.vakjes, fase: beste.fase, kleuren: paar };
  // Een rij met alleen lossen hangt nergens aan vast.
  if (techniek === 'inset' && langsteKetting(maakInset(mozaiek)) === Infinity) return { mozaiek: null, reden: 'lossen' };
  return { mozaiek, reden: null };
}

/** Vergelijkt elke laag met het motief uit het plaatje en geeft de slechtste. */
function kwijt({ tegel }: Variant, rijen: number, vakjes: Vakjes, paar: readonly [number, number]): number {
  const uit: number[] = [];
  for (let laag = 0; laag * rijen < vakjes.length; laag++) {
    const deel = vakjes.slice(laag * rijen, (laag + 1) * rijen).map((rij) => rij.map((k) => paar[k]!));
    const opzij = tegel.verspringt && laag % 2 ? deel[0]!.length / 2 : 0;
    uit.push(verlies(tegel, deel.map((rij) => rij.map((_, s) => rij[(s + opzij) % rij.length]!))));
  }
  return Math.max(...uit);
}

/** Het motief zoals je het na het haken ziet, in de kleurnummers van het plaatje. */
export const alsMotief = ({ vakjes, kleuren }: Mozaiek): Vakjes => vakjes.map((rij) => rij.map((k) => kleuren[k]!));

/**
 * Het telpatroon voor overlay. Een stokje in rij r ligt over rij r - 1. Rij 1 en 2 zijn vasten,
 * het motief is rij 3 en hoger, en rij 3 sluit aan op de bovenste rij van het motief eronder.
 */
export function maakOverlay({ vakjes, fase, kleuren }: Mozaiek): Telpatroon {
  const n = vakjes.length;
  // In haakvolgorde: rij 0 is onder, steek 0 is rechts.
  const h = [...vakjes].reverse().map((rij) => [...rij].reverse());
  const eigen = h.map((_, k) => rijkleur(n - 1 - k, fase));
  const rijen: Telrij[] = [];
  const voegToe = (kleur: number, steken: Telrij['steken']) => rijen.push({ nummer: rijen.length + 1, kleur: kleuren[kleur]!, steken });
  voegToe(eigen[0]!, h[0]!.map(() => ({ kleur: kleuren[eigen[0]!]!, soort: 'vaste' })));
  voegToe(eigen[1]!, h[n - 1]!.map((k) => ({ kleur: kleuren[k]!, soort: 'vaste' })));
  h.forEach((rij, k) => {
    const onder = (k + n - 1) % n;
    voegToe(eigen[k]!, rij.map((zichtbaar, s) => ({ kleur: kleuren[zichtbaar]!, soort: h[onder]![s] !== eigen[onder] ? 'stokje' : 'vaste' })));
  });
  const telpatroon = { rijen, herhaalVan: 3, herhaalTot: n + 2 };
  if (!isHaakbaar(telpatroon)) throw new Error('Het telpatroon klopt niet met het motief');
  return telpatroon;
}

/** Haakt het telpatroon na, drie motieven hoog plus de slotrij, en kijkt of het motief eruit komt. */
export function isHaakbaar({ rijen, herhaalVan, herhaalTot }: Telpatroon): boolean {
  const n = herhaalTot - herhaalVan + 1;
  const volgorde = [...rijen.slice(0, herhaalVan - 1), ...Array.from({ length: 3 * n + 1 }, (_, i) => rijen[herhaalVan - 1 + (i % n)]!)];
  const werk = volgorde.map((rij) => rij.steken.map(() => rij.kleur));
  for (let r = 0; r < volgorde.length; r++) {
    for (const [s, { soort }] of volgorde[r]!.steken.entries()) {
      if (soort !== 'stokje') continue;
      // Het stokje gaat in de steek van twee rijen terug. Die heeft dezelfde kleur en er ligt nog geen stokje overheen.
      const kan = r >= 2 && volgorde[r - 2]!.kleur === volgorde[r]!.kleur && volgorde[r - 1]!.kleur !== volgorde[r]!.kleur && volgorde[r - 1]!.steken[s]!.soort !== 'stokje';
      if (!kan) return false;
      werk[r - 1]![s] = volgorde[r]!.kleur;
    }
  }
  // De slotrij zelf wordt pas af door een rij erboven, dus die telt niet mee.
  return volgorde.slice(0, -1).every((rij, r) => rij.steken.every(({ kleur }, s) => werk[r]![s] === kleur));
}

/**
 * Overlay met negatieve steek: waar geen stokje staat en in de rij eronder wel, komt de negatieve steek.
 * De onderste rij van het motief kijkt naar de bovenste, want daar komt hij bij het herhalen op te liggen.
 */
export function maakNegatief(mozaiek: Mozaiek): Telpatroon {
  const overlay = maakOverlay(mozaiek);
  const rijen = overlay.rijen.map((rij, r) => {
    const onder = overlay.rijen[rij.nummer === overlay.herhaalVan ? overlay.herhaalTot - 1 : r - 1];
    return {
      ...rij,
      steken: rij.steken.map((steek, s) => ({ ...steek, soort: steek.soort === 'vaste' && onder?.steken[s]!.soort === 'stokje' ? ('negatief' as const) : steek.soort })),
    };
  });
  return { ...overlay, rijen };
}

/** Wat je aan de achterkant ziet, bovenste rij eerst. De achterkant loopt één rij achter op de voorkant. */
export function achterkant(telpatroon: Telpatroon): Vakjes {
  const { rijen, herhaalVan } = telpatroon;
  const motief = rijen.slice(herhaalVan - 1);
  return motief
    .map((rij, r) => {
      const volgende = motief[(r + 1) % motief.length]!;
      return rij.steken.map((_, s) => (volgende.steken[s]!.soort === 'negatief' ? volgende.kleur! : rij.kleur!));
    })
    .reverse(); // van achteren gezien draait links en rechts om, dus steek 1 staat hier links
}

/** Inset: dezelfde stokjes, met lossen waar de volgende rij een stokje krijgt. Elke rij is heen en terug in dezelfde kleur. */
export function maakInset(mozaiek: Mozaiek): Telpatroon {
  const overlay = maakOverlay(mozaiek);
  const { rijen, herhaalVan } = overlay;
  return {
    ...overlay,
    rijen: rijen.map((rij, r) => {
      const volgende = rijen[r + 1] ?? rijen[herhaalVan - 1]!;
      return { ...rij, steken: rij.steken.map(({ kleur, soort }, s) => ({ kleur, soort: volgende.steken[s]!.soort === 'stokje' ? 'losse' : soort })) };
    }),
  };
}

/** De langste ketting van lossen, ook over de rand van het motief heen. Oneindig als een rij alleen uit lossen bestaat. */
export function langsteKetting({ rijen }: Telpatroon): number {
  let langst = 0;
  for (const { steken } of rijen) {
    if (steken.every((s) => s.soort === 'losse')) return Infinity;
    let n = 0;
    for (const { soort } of [...steken, ...steken]) langst = Math.max(langst, (n = soort === 'losse' ? n + 1 : 0));
  }
  return langst;
}
