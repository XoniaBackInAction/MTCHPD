import { expect, test } from 'vitest';
import { schatTapestry } from '../src/domein/garen';
import { maakTapestry } from '../src/domein/telpatroon';

const effen = maakTapestry(Array.from({ length: 10 }, () => new Array<number>(12).fill(0)));
const helft = maakTapestry(Array.from({ length: 10 }, () => [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1]));

test('één kleur: 12 vasten zijn 50 cm, met draadeinden, opzetrij en 10% extra', () => {
  // 10 rijen van 50 + 30 cm, en een opzetrij van 79 + 30 cm, samen 9,09 m; met 10% extra 9,999 m.
  expect([...schatTapestry(effen, 1, 10).meters]).toEqual([[0, 10]]);
});

test('de kleur die meeloopt, telt mee met 7 cm per 12 steken', () => {
  const { meters, opzetkleur } = schatTapestry(helft, 1, 10);
  expect(opzetkleur).toBe(0);
  // Kleur 1: 10 x (5 x 50/12 + 7 x 7/12 + 30) cm = 5,49 m; met 10% extra 6,04 m.
  expect(meters.get(1)).toBe(7);
});

test('meer motieven kosten meer garen en geven een groter werk', () => {
  const klein = schatTapestry(helft, 1, 10);
  const groot = schatTapestry(helft, 4, 40);
  expect(groot.meters.get(0)!).toBeGreaterThan(8 * klein.meters.get(0)!);
  expect(klein.breedCm).toBe(7);
  expect(groot.breedCm).toBe(28);
  expect(groot.hoogCm).toEqual([28, 32]);
});

test('een kleur die niet in een rij zit, telt daar niet mee', () => {
  const streep = maakTapestry([...Array.from({ length: 9 }, () => new Array<number>(12).fill(0)), new Array<number>(12).fill(1)]);
  // Eén rij van 50 + 30 cm, met 10% extra 0,88 m.
  expect(schatTapestry(streep, 1, 10).meters.get(1)).toBe(1);
});
