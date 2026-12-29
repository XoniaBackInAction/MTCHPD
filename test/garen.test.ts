import { expect, test } from 'vitest';
import { schatMozaiek, schatTapestry } from '../src/domein/garen';
import { maakInset, maakNegatief, maakOverlay, type Mozaiek } from '../src/domein/mozaiek';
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
  expect(groot.hoogCm).toBe(23);
});

test('een kleur die niet in een rij zit, telt daar niet mee', () => {
  const streep = maakTapestry([...Array.from({ length: 9 }, () => new Array<number>(12).fill(0)), new Array<number>(12).fill(1)]);
  // Eén rij van 50 + 30 cm, met 10% extra 0,88 m.
  expect(schatTapestry(streep, 1, 10).meters.get(1)).toBe(1);
});

// 10 steken breed, 4 rijen: in de bovenste rij ligt kleur 0 met 4 stokjes over kleur 1 heen.
const MOTIEF: Mozaiek = {
  vakjes: [new Array(10).fill(0), [0, 0, 1, 1, 1, 1, 1, 1, 0, 0], new Array(10).fill(0), new Array(10).fill(1)],
  fase: 0,
  kleuren: [0, 1],
  groepen: [0, 1],
};

test('overlay: vasten 50 cm en stokjes 85 cm per 12, met kantsteken, beginrijen, slotrij en draadeinden', () => {
  const { meters, steken, rijen, breedCm, hoogCm } = schatMozaiek(maakOverlay(MOTIEF), 1, 4, false);
  expect([steken, rijen, breedCm, hoogCm]).toEqual([12, 7, 7, 4]);
  // Kleur 1 heeft rij 1, 3, 5 en 7: vier rijen van 50 + 30 cm, met 10% extra 3,52 m.
  // Kleur 0 heeft rij 2, 4 en 6, met 4 stokjes: drie rijen van 80 cm plus 4 keer 35/12 cm, met 10% extra 2,77 m.
  expect([...meters]).toEqual([[0, 3], [1, 4]]);
});

test('de negatieve steek kost meer garen dan gewone overlay, inset ook per rij omdat je heen en terug haakt', () => {
  const totaal = (g: { meters: ReadonlyMap<number, number> }) => [...g.meters.values()].reduce((a, b) => a + b, 0);
  const overlay = totaal(schatMozaiek(maakOverlay(MOTIEF), 8, 40, false));
  expect(totaal(schatMozaiek(maakNegatief(MOTIEF), 8, 40, false))).toBeGreaterThan(overlay);
  expect(totaal(schatMozaiek(maakInset(MOTIEF), 8, 40, true))).toBeGreaterThan(overlay);
});

test('overlay met drie kleuren: een kleur die meeloopt in de rij telt mee met 7 cm per 12 steken', () => {
  const drie: Mozaiek = { vakjes: [new Array(10).fill(0), [1, 1, 1, 1, 1, 2, 2, 2, 2, 2], new Array(10).fill(0), new Array(10).fill(1)], fase: 0, kleuren: [0, 1, 2], groepen: [0, 1, 1] };
  // Kleur 2 zit alleen in rij 5: 5 vasten, 7 steken meelopen en 30 cm draadeinden is 55 cm, met 10% extra 0,6 m.
  expect(schatMozaiek(maakOverlay(drie), 1, 4, false).meters.get(2)).toBe(1);
  // Drie motieven breed: 15 vasten en 17 steken meelopen is 1,02 m, met 10% extra 1,13 m.
  expect(schatMozaiek(maakOverlay(drie), 3, 4, false).meters.get(2)).toBe(2);
});
