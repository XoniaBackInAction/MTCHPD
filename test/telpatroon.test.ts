import { expect, test } from 'vitest';
import { langsteMeeloop, maakTapestry } from '../src/domein/telpatroon';
import { heelMotief } from '../src/domein/vakjes';

// Bovenste rij eerst, zoals je het op het scherm ziet.
const MOTIEF = [[0, 0, 0, 1], [0, 1, 2, 2]];

test('tapestry: rij 1 is onderaan en steek 1 is rechts', () => {
  const { rijen, herhaalVan, herhaalTot } = maakTapestry(MOTIEF);
  expect(rijen.map((r) => r.nummer)).toEqual([1, 2]);
  expect(rijen.map((r) => r.steken.map((s) => s.kleur).join(''))).toEqual(['2210', '1000']);
  expect(rijen.every((r) => r.kleuren === null && r.steken.every((s) => s.soort === 'vaste'))).toBe(true);
  expect([herhaalVan, herhaalTot]).toEqual([1, 2]);
});

test('een verspringend motief krijgt een tweede laag, een half motief opzij', () => {
  expect(heelMotief(MOTIEF, true)).toEqual([...MOTIEF, [0, 1, 0, 0], [2, 2, 0, 1]]);
  expect(heelMotief(MOTIEF, false)).toEqual(MOTIEF);
});

test('hoe lang een draad ongebruikt meeloopt, telt door in het motief ernaast', () => {
  expect(langsteMeeloop(maakTapestry([[0, 0, 1, 0, 0]]))).toBe(4);
  expect(langsteMeeloop(maakTapestry([[1, 1, 1]]))).toBe(0);
});
