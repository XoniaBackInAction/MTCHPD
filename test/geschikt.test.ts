import { describe, expect, test } from 'vitest';
import { beoordeel, redenen, score } from '../src/domein/geschikt';
import { leesPlaatje, type Variant } from '../src/domein/lezen';
import { patroon } from './patronen';

const maak = (rijen: string[], verlies = 0): Variant => ({
  steken: rijen[0]!.length, rijen: rijen.length, precies: false, verlies,
  vakjes: rijen.map((r) => [...r].map(Number)),
  tegel: { breedte: 0, hoogte: 0, verspringt: false, spiegel: false, nummers: new Uint8Array(), aantalKleuren: 6 },
});
const keer = (n: number, rij: string) => Array.from({ length: n }, () => rij);

describe('redenen', () => {
  test('een goed motief heeft er geen', () => expect(redenen(maak(keer(8, '01201201')))).toEqual([]));
  test('60 rijen mag, 61 niet', () => {
    expect(redenen(maak(keer(60, '01010101')))).toEqual([]);
    expect(redenen(maak(keer(61, '01010101')))[0]).toMatch(/61 rijen hoog/);
  });
  test('7 rijen is te laag', () => expect(redenen(maak(keer(7, '01010101')))[0]).toMatch(/7 rijen hoog/));
  test('4 kleuren in een rij mag niet, 6 in totaal wel', () => {
    expect(redenen(maak([...keer(4, '01201201'), ...keer(4, '34534534')]))).toEqual([]);
    expect(redenen(maak([...keer(7, '01201201'), '01230000']))).toEqual(['Er is 1 rij met 4 kleuren. Meer dan 3 kleuren in een rij is niet goed te haken.']);
  });
  test('één kleur is geen motief', () => expect(redenen(maak(keer(8, '00000000')))[0]).toMatch(/maar één kleur/));
  test('15% kwijt mag nog, meer niet', () => {
    expect(score(0.15)).toBe(75);
    expect(redenen(maak(keer(8, '01010101'), 0.15))).toEqual([]);
    expect(redenen(maak(keer(8, '01010101'), 0.18))[0]).toMatch(/kleine delen weg/);
  });
});

describe('beoordelen van de testplaatjes', () => {
  test.each([
    ['bloemen recht', 30], ['bloemen verspringend', 30], ['hartjes', 30], ['schubben', 30],
    ['ster in vakjes', 16], ['bloemen met ruis', 30],
    ['ruiten in vier kleuren', null], ['vijf kleuren naast elkaar', null], ['fijne lijntjes', null],
  ])('%s: %s', (naam, breedte) => {
    const u = leesPlaatje(patroon(naam).beeld())!;
    const { advies } = beoordeel(u);
    expect(advies === null ? null : u.varianten[advies]!.steken).toBe(breedte);
  });
});
