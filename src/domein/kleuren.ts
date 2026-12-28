// De vaste lijst van 12 kleuren. De namen en codes zijn door Sonia goedgekeurd (PRD fase 0).
export const PALET = [
  { naam: 'zwart', code: '#1A1A1A' },
  { naam: 'wit', code: '#FFFFFF' },
  { naam: 'naturel', code: '#F3EAD3' },
  { naam: 'bruin', code: '#7B4A2A' },
  { naam: 'rood', code: '#FF1A1A' },
  { naam: 'geel', code: '#FFEB00' },
  { naam: 'blauw', code: '#1F1FCC' },
  { naam: 'roze', code: '#F7A8C8' },
  { naam: 'paars', code: '#9B1FE0' },
  { naam: 'mint', code: '#A8E6CF' },
  { naam: 'donkergroen', code: '#1E6B34' },
  { naam: 'lichtgroen', code: '#A6E23A' },
] as const;

export type Paletkleur = (typeof PALET)[number];

// Een patroon noemt zijn kleuren A tot en met F, dus het zijn er hooguit zes.
export const KLEURLETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export type Kleurletter = (typeof KLEURLETTERS)[number];

export type Kleurkeuze = Readonly<Partial<Record<Kleurletter, Paletkleur>>>;

export function isKleurletter(letter: string): letter is Kleurletter {
  return (KLEURLETTERS as readonly string[]).includes(letter);
}

/** Koppelt letters aan paletkleuren, bijvoorbeeld { A: 'rood', B: 'wit' }. Weigert onbekende letters en kleuren. */
export function maakKleurkeuze(namen: Readonly<Record<string, string>>): Kleurkeuze {
  const keuze: Partial<Record<Kleurletter, Paletkleur>> = {};
  for (const [letter, naam] of Object.entries(namen)) {
    if (!isKleurletter(letter)) throw new Error(`Kleurletter ${letter} bestaat niet; gebruik A tot en met F`);
    const kleur = PALET.find((k) => k.naam === naam);
    if (!kleur) throw new Error(`Kleur ${naam} staat niet in de lijst`);
    keuze[letter] = kleur;
  }
  return keuze;
}
