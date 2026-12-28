import { expect, test } from 'vitest';
import { maakKleurkeuze } from '../src/domein/kleuren';
import { maakPatroon } from '../src/domein/patroon';
import { maakRaster } from '../src/domein/raster';
import { TECHNIEKEN, leesvolgorde } from '../src/domein/technieken';

// Een raster van alleen A, breedte × hoogte.
const leeg = (breedte: number, hoogte: number) => Array.from({ length: hoogte }, () => 'A'.repeat(breedte));

test.each([[8, 8], [30, 37], [45, 60]])('een raster van %i breed en %i hoog mag', (breedte, hoogte) => {
  const raster = maakRaster(leeg(breedte, hoogte));
  expect([raster.breedte, raster.hoogte]).toEqual([breedte, hoogte]);
});

test.each([[7, 10], [46, 30], [30, 61], [10, 7], [0, 0]])('een raster van %i breed en %i hoog wordt geweigerd', (breedte, hoogte) => {
  expect(() => maakRaster(leeg(breedte, hoogte))).toThrow(/breed|hoog/);
});

test('elke rij moet even breed zijn', () => {
  expect(() => maakRaster([...leeg(8, 8), 'AAAAAAA'])).toThrow('even breed');
});

test('een vakje heeft een kleurletter van A tot en met F', () => {
  expect(() => maakRaster([...leeg(8, 7), 'AAAGAAAA'])).toThrow('Kleurletter G');
});

test('alle vier de technieken staan in de lijst en alleen standaard steken komt niet later', () => {
  expect(TECHNIEKEN.map((t) => [t.naam, t.komtLater])).toEqual([
    ['Standaard steken (tapestry)', false],
    ['Overlay mozaïek', true],
    ['Overlay mozaïek met negatieve steek', true],
    ['Inset mozaïek', true],
  ]);
});

// Bovenste rij eerst, zoals je het op het scherm ziet. Onderste rij: links A, rechts F.
const herkenbaar = maakRaster([...leeg(8, 6), 'BCDEFABC', 'ABCDEFEF']);

test.each(['standaard', 'overlay', 'overlay-negatief'] as const)('%s: toer 1 is onderaan en elke toer gaat van rechts naar links', (techniek) => {
  const vakjes = leesvolgorde(herkenbaar, techniek);
  expect(vakjes).toHaveLength(64);
  expect(vakjes[0]).toEqual({ toer: 1, steek: 1, letter: 'F' });
  expect(vakjes.slice(0, 8).map((v) => v.letter).join('')).toBe('FEFEDCBA');
  expect(vakjes[8]).toEqual({ toer: 2, steek: 1, letter: 'C' });
  expect(vakjes.slice(8, 16).map((v) => v.letter).join('')).toBe('CBAFEDCB');
  expect(vakjes[63]).toEqual({ toer: 8, steek: 8, letter: 'A' });
});

test('inset haak je heen en weer; die leesrichting komt later', () => {
  expect(() => leesvolgorde(herkenbaar, 'inset')).toThrow('Inset mozaïek komt later');
});

const zwartWit = maakKleurkeuze({ A: 'zwart', B: 'wit' });

test('een patroon is een raster met kleuren, een techniek en alleen vasten', () => {
  const raster = maakRaster([...leeg(8, 7), 'ABABABAB']);
  expect(maakPatroon(raster, zwartWit, 'standaard')).toEqual({ raster, kleuren: zwartWit, techniek: 'standaard', steek: 'vaste' });
});

test('elke letter in het raster heeft een kleur nodig', () => {
  expect(() => maakPatroon(herkenbaar, zwartWit, 'standaard')).toThrow('Kleurletter C heeft nog geen kleur');
});

test.each([
  ['overlay', 'Overlay mozaïek komt later'],
  ['overlay-negatief', 'Overlay mozaïek met negatieve steek komt later'],
  ['inset', 'Inset mozaïek komt later'],
] as const)('een patroon in %s komt later', (techniek, melding) => {
  expect(() => maakPatroon(maakRaster(leeg(8, 8)), zwartWit, techniek)).toThrow(melding);
});
