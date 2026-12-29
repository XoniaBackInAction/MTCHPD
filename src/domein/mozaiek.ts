import type { Variant } from './lezen';
import { botsingen, rijgroep, zoekHaakbaar, type Groepen } from './overlay';
import type { Telpatroon, Telrij } from './telpatroon';
import { heelMotief, verdeelInVakjes, type Vakjes } from './vakjes';
import { verlies } from './verlies';

/** Een motief dat haakbaar is in overlay en inset, bovenste rij eerst. De vakjes zijn plekken in de lijst `kleuren`. */
export type Mozaiek = Readonly<{
  vakjes: Vakjes;
  /** Bepaalt met welke groep kleuren de bovenste rij gehaakt wordt. */
  fase: 0 | 1;
  /** De kleurnummers uit het plaatje. */
  kleuren: readonly number[];
  /** Per kleur in welke groep hij zit. De rijen gebruiken om en om groep 0 en groep 1. */
  groepen: Groepen;
}>;

export type Mozaiekuitkomst = Readonly<{ mozaiek: Mozaiek; reden: null; /** Het motief wordt grover dan op het plaatje. De bezoeker beslist zelf. */ grof: boolean } | { mozaiek: null; reden: 'kleuren' | 'verschil' | 'lossen' }>;

/**
 * Hoogte van een rij in het telpatroon gedeeld door de breedte van een steek. Elke techniek rekt anders uit, dus elke
 * techniek krijgt een eigen aantal rijen. Overlay is opgemeten; inset (heen en terug) is van een foto afgelezen.
 */
export const VERHOUDING = { overlay: 1.08, inset: 1.8 } as const;

// Boven GROF verliest het motief zichtbaar vorm. Wat dan nog mooi is, verschilt per motief, dus dat laten we zien met een
// waarschuwing. Pas boven MAX_VERLIES blijft er te weinig over.
const GROF = 0.05;
const MAX_VERLIES = 0.15;

/** Aantal stappen om te kijken of een verdeling van de kleuren kans maakt. */
const KORT = 60_000;
/** Zoveel kleuren mogen er in één rij meelopen. */
const MAX_PER_RIJ = 3;

/** Alle manieren om de kleuren over twee soorten rijen te verdelen. Kleur 0 zit altijd in groep 0. */
export function verdelingen(aantal: number): Groepen[] {
  return Array.from({ length: 2 ** (aantal - 1) - 1 }, (_, i) => Array.from({ length: aantal }, (_, k) => (k && (i + 1) & (1 << (k - 1)) ? 1 : 0)) as (0 | 1)[])
    .filter((g) => ([0, 1] as const).every((soort) => g.filter((x) => x === soort).length <= MAX_PER_RIJ));
}

/** Zoekt het haakbare motief dat het meest op het plaatje lijkt, in de verhouding van de techniek. */
export function maakMozaiek(variant: Variant, techniek: keyof typeof VERHOUDING): Mozaiekuitkomst {
  const kleuren = [...new Set(variant.vakjes.flat())].sort((a, b) => a - b);
  const keuzes = verdelingen(kleuren.length).flatMap((groepen) => ([0, 1] as const).map((fase) => ({ groepen, fase })));
  if (!keuzes.length) return { mozaiek: null, reden: 'kleuren' };
  const { spiegel, verspringt } = variant.tegel;
  const maakDoel = (vakjes: Vakjes) => {
    const doel = heelMotief(vakjes, verspringt).map((rij) => rij.map((k) => Math.max(0, kleuren.indexOf(k))));
    // De kleur wisselt elke rij, dus het motief heeft een even aantal rijen nodig. Anders komt het er twee keer in.
    return doel.length % 2 ? [...doel, ...doel] : doel;
  };

  // Overlay is maar een klein beetje langer. Is het motief zo al haakbaar, dan blijft het precies gelijk.
  if (techniek === 'overlay') {
    const doel = maakDoel(variant.vakjes);
    const past = keuzes.find(({ groepen, fase }) => botsingen(doel, fase, groepen) === 0);
    if (past) return { mozaiek: { vakjes: doel, kleuren, ...past }, reden: null, grof: false };
  }

  const { tegel, steken } = variant;
  const rijhoogte = VERHOUDING[techniek];
  const rijen = 2 * Math.max(1, Math.round((steken * tegel.hoogte) / tegel.breedte / rijhoogte / 2));
  const doel = maakDoel(verdeelInVakjes(tegel, steken, rijen));
  const zoek = (keuze: (typeof keuzes)[number], stappen?: number) => {
    const gevonden = zoekHaakbaar({ doel, ...keuze, spiegel, verspringt, rijhoogte, stappen });
    return { ...keuze, vakjes: gevonden?.vakjes, verschil: gevonden?.verschil ?? Infinity };
  };
  const besteEerst = (a: { verschil: number }, b: { verschil: number }) => a.verschil - b.verschil || 0;
  // Bij meer dan twee kleuren zijn er veel verdelingen. Zoek eerst kort bij allemaal, en daarna goed bij de beste twee.
  const kansrijk = keuzes.length > 2 ? keuzes.map((k) => zoek(k, KORT)).sort(besteEerst).slice(0, 2) : keuzes;
  const beste = kansrijk.map(({ groepen, fase }) => zoek({ groepen, fase })).sort(besteEerst)[0]!;
  const weg = beste.vakjes ? kwijt(variant, rijen, beste.vakjes, kleuren) : 1;
  if (!beste.vakjes || weg > MAX_VERLIES) return { mozaiek: null, reden: 'verschil' };
  const mozaiek = { vakjes: beste.vakjes, fase: beste.fase, kleuren, groepen: beste.groepen };
  // Een rij met alleen lossen hangt nergens aan vast.
  if (techniek === 'inset' && langsteKetting(maakInset(mozaiek)) === Infinity) return { mozaiek: null, reden: 'lossen' };
  return { mozaiek, reden: null, grof: weg > GROF };
}

/** Vergelijkt elke laag met het motief uit het plaatje en geeft de slechtste. */
function kwijt({ tegel }: Variant, rijen: number, vakjes: Vakjes, kleuren: readonly number[]): number {
  const uit: number[] = [];
  for (let laag = 0; laag * rijen < vakjes.length; laag++) {
    const deel = vakjes.slice(laag * rijen, (laag + 1) * rijen).map((rij) => rij.map((k) => kleuren[k]!));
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
export function maakOverlay({ vakjes, fase, kleuren, groepen }: Mozaiek): Telpatroon {
  const n = vakjes.length;
  // In haakvolgorde: rij 0 is onder, steek 0 is rechts.
  const h = [...vakjes].reverse().map((rij) => [...rij].reverse());
  const groepVan = h.map((_, k) => rijgroep(n - 1 - k, fase));
  const bedekt = h.map((rij, k) => rij.map((kleur) => groepen[kleur] !== groepVan[k]));
  // Met welke draad je elke steek haakt. Komt er een stokje overheen, dan haak je door met de draad die je al in je hand hebt.
  const draden = h.map((rij, k) => {
    const vrij = bedekt[k]!.lastIndexOf(false);
    let hand = vrij < 0 ? groepen.indexOf(groepVan[k]!) : rij[vrij]!;
    return rij.map((kleur, s) => (bedekt[k]![s] ? hand : (hand = kleur)));
  });
  const rijen: Telrij[] = [];
  const voegToe = (k: number, steken: readonly Readonly<{ kleur: number; soort: 'vaste' | 'stokje' }>[]) =>
    rijen.push({
      nummer: rijen.length + 1,
      kleuren: [...new Set(draden[k]!)].sort((a, b) => a - b).map((d) => kleuren[d]!),
      steken: steken.map(({ kleur, soort }, s) => ({ kleur: kleuren[kleur]!, draad: kleuren[draden[k]![s]!]!, soort })),
    });
  voegToe(0, draden[0]!.map((kleur) => ({ kleur, soort: 'vaste' })));
  voegToe(n - 1, h[n - 1]!.map((kleur) => ({ kleur, soort: 'vaste' })));
  h.forEach((rij, k) => voegToe(k, rij.map((kleur, s) => ({ kleur, soort: bedekt[(k + n - 1) % n]![s] ? 'stokje' : 'vaste' }))));
  const telpatroon = { rijen, herhaalVan: 3, herhaalTot: n + 2 };
  if (!isHaakbaar(telpatroon)) throw new Error('Het telpatroon klopt niet met het motief');
  return telpatroon;
}

/** Haakt het telpatroon na, drie motieven hoog plus de slotrij, en kijkt of het motief eruit komt. */
export function isHaakbaar({ rijen, herhaalVan, herhaalTot }: Telpatroon): boolean {
  const n = herhaalTot - herhaalVan + 1;
  const volgorde = [...rijen.slice(0, herhaalVan - 1), ...Array.from({ length: 3 * n + 1 }, (_, i) => rijen[herhaalVan - 1 + (i % n)]!)];
  const werk = volgorde.map((rij) => rij.steken.map((s) => s.draad));
  for (let r = 0; r < volgorde.length; r++) {
    const apart = (een: number, twee: number) => volgorde[een]!.kleuren!.every((k) => !volgorde[twee]!.kleuren!.includes(k));
    for (const [s, { soort, draad }] of volgorde[r]!.steken.entries()) {
      if (soort !== 'stokje') continue;
      // Het stokje gaat in de steek van twee rijen terug. Die rij heeft andere kleuren dan de rij ertussen, en er ligt nog geen stokje overheen.
      const kan = r >= 2 && apart(r - 1, r) && apart(r - 1, r - 2) && volgorde[r - 1]!.steken[s]!.soort !== 'stokje';
      if (!kan) return false;
      werk[r - 1]![s] = draad;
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
      return rij.steken.map(({ draad }, s) => (volgende.steken[s]!.soort === 'negatief' ? volgende.steken[s]!.draad : draad));
    })
    .reverse(); // van achteren gezien draait links en rechts om, dus steek 1 staat hier links
}

/** Inset: dezelfde stokjes, met lossen waar de volgende rij een stokje krijgt. Elke rij is heen en terug in dezelfde kleuren. */
export function maakInset(mozaiek: Mozaiek): Telpatroon {
  const overlay = maakOverlay(mozaiek);
  const { rijen, herhaalVan } = overlay;
  return {
    ...overlay,
    rijen: rijen.map((rij, r) => {
      const volgende = rijen[r + 1] ?? rijen[herhaalVan - 1]!;
      return { ...rij, steken: rij.steken.map(({ soort, ...steek }, s) => ({ ...steek, soort: volgende.steken[s]!.soort === 'stokje' ? 'losse' : soort })) };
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
