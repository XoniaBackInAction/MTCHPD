import { expect, test } from 'vitest';
import { KLEURLETTERS, PALET, maakKleurkeuze } from '../src/domein/kleuren';

test('het palet heeft precies 12 kleuren met een eigen naam en kleurcode', () => {
  expect(PALET).toHaveLength(12);
  expect(new Set(PALET.map((kleur) => kleur.naam)).size).toBe(12);
  expect(new Set(PALET.map((kleur) => kleur.code)).size).toBe(12);
});

test('de kleurcodes zijn de codes die Sonia heeft goedgekeurd', () => {
  expect(Object.fromEntries(PALET.map((kleur) => [kleur.naam, kleur.code]))).toEqual({
    zwart: '#1A1A1A',
    wit: '#FFFFFF',
    naturel: '#F3EAD3',
    bruin: '#7B4A2A',
    rood: '#FF1A1A',
    geel: '#FFEB00',
    blauw: '#1F1FCC',
    roze: '#F7A8C8',
    paars: '#9B1FE0',
    mint: '#A8E6CF',
    donkergroen: '#1E6B34',
    lichtgroen: '#A6E23A',
  });
});

test('de kleurletters zijn A tot en met F', () => {
  expect(KLEURLETTERS).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
});

test('elke letter van A tot en met F wijst naar één paletkleur', () => {
  const keuze = maakKleurkeuze({ A: 'zwart', B: 'wit', C: 'rood', D: 'geel', E: 'blauw', F: 'mint' });
  expect(keuze.A).toEqual({ naam: 'zwart', code: '#1A1A1A' });
  expect(keuze.F).toEqual({ naam: 'mint', code: '#A8E6CF' });
});

test('minder dan zes kleuren mag ook', () => {
  expect(Object.keys(maakKleurkeuze({ A: 'rood', B: 'wit' }))).toEqual(['A', 'B']);
});

test('een zevende letter wordt geweigerd', () => {
  expect(() =>
    maakKleurkeuze({ A: 'zwart', B: 'wit', C: 'rood', D: 'geel', E: 'blauw', F: 'mint', G: 'roze' }),
  ).toThrow('Kleurletter G bestaat niet');
});

test('een kleur buiten de lijst wordt geweigerd', () => {
  expect(() => maakKleurkeuze({ A: 'oranje' })).toThrow('Kleur oranje staat niet in de lijst');
});
