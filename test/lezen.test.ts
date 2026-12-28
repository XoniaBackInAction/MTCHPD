import { describe, expect, test } from 'vitest';
import { leesPlaatje, type Uitkomst } from '../src/domein/lezen';
import { STER, patroon, teken, vakplaatje } from './patronen';

const gelezen = new Map<string, Uitkomst>();
const opnieuw = (naam: string) => leesPlaatje(patroon(naam).beeld())!;
const lees = (naam: string) => gelezen.get(naam) ?? gelezen.set(naam, opnieuw(naam)).get(naam)!;
const namen = (u: Uitkomst) => u.kleuren.map((k) => k.naam);
const variant = (u: Uitkomst, steken: number) => u.varianten.find((v) => v.steken === steken)!;

/** Zijn dit dezelfde vakjes als je het motief rondschuift? */
function zelfdeMotief(a: number[][], b: number[][]) {
  const [h, w] = [a.length, a[0]!.length];
  if (b.length !== h || b[0]!.length !== w) return false;
  const tekst = b.flat().join('');
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (a.map((_, r) => a[r]!.map((_, s) => a[(r + y) % h]![(s + x) % w]).join('')).join('') === tekst) return true;
  return false;
}

describe('kleuren', () => {
  test.each([
    ['bloemen verspringend', ['wit', 'rood', 'geel']],
    ['hartjes', ['roze', 'rood', 'wit']],
    ['ruiten in vier kleuren', ['wit', 'mint', 'blauw', 'geel']],
    ['bloemen met ruis', ['wit', 'zwart']],
  ])('%s', (naam, kleuren) => expect(namen(lees(naam))).toEqual(kleuren));

  test('twee kleuren uit het plaatje worden nooit dezelfde kleur', () => {
    const u = leesPlaatje(vakplaatje(STER, { '#': [220, 40, 40], '.': [150, 10, 10] }, 9))!;
    expect(new Set(namen(u)).size).toBe(2);
  });
});

describe('vakjes', () => {
  test('een motief wordt 30 en 44 steken breed, met een even aantal rijen', () => {
    expect(lees('bloemen verspringend').varianten.map((v) => [v.steken, v.rijen, v.precies])).toEqual([[30, 20, false], [44, 30, false]]);
  });

  test.each([1, 7, 9, 12.5])('een plaatje met vakjes van %s punten wordt precies overgenomen', (vak) => {
    const u = leesPlaatje(vakplaatje(STER, { '#': [20, 20, 20], '.': [255, 255, 255] }, vak))!;
    const v = u.varianten[0]!;
    expect([v.precies, v.steken, v.rijen]).toEqual([true, 16, 16]);
    const wit = namen(u).indexOf('wit');
    expect(zelfdeMotief(v.vakjes, STER.map((rij) => [...rij].map((t) => (t === '.' ? wit : 1 - wit))))).toBe(true);
  });

  test('een verspringend plaatje met vakjes wordt ook precies overgenomen', () => {
    const laag = STER.map((r) => `....${r}....`);
    const half = laag.map((r) => r.slice(12) + r.slice(0, 12));
    const v = leesPlaatje(vakplaatje([...laag, ...half], { '#': [20, 20, 20], '.': [255, 255, 255] }, 6))!;
    expect(v.verspringt).toBe(true);
    expect([v.varianten[0]!.precies, v.varianten[0]!.steken, v.varianten[0]!.rijen]).toEqual([true, 24, 16]);
  });

  test('een getekend plaatje heeft geen vakjes', () => {
    for (const naam of ['bloemen recht', 'hartjes', 'schubben']) expect(lees(naam).varianten.some((v) => v.precies)).toBe(false);
  });

  test('een bloem staat heel in het motief: aan de rand is alleen achtergrond', () => {
    const { vakjes } = variant(lees('bloemen recht'), 30);
    expect(new Set([...vakjes[0]!, ...vakjes.at(-1)!, ...vakjes.map((r) => r[0]!), ...vakjes.map((r) => r.at(-1)!)]).size).toBe(1);
  });

  test('links en rechts gelijk in het plaatje is links en rechts gelijk in de steken', () => {
    const { vakjes } = variant(lees('hartjes'), 30);
    for (const rij of vakjes) for (let s = 1; s < 15; s++) expect(rij[15 + s]).toBe(rij[15 - s]);
  });

  test('een dun lijntje blijft', () => {
    const u = leesPlaatje(teken(400, 400, (x, y) => (Math.hypot((x % 130) - 65, (y % 130) - 65) < 40 || Math.abs((x % 130) - 3) < 1.2 ? [0, 0, 0] : [255, 255, 255])))!;
    const { vakjes } = variant(u, 30);
    expect(vakjes[0]!.map((_, s) => vakjes.every((r) => r[s] !== vakjes[0]!.at(-1))).filter(Boolean).length).toBe(1);
  });

  test('hetzelfde plaatje geeft hetzelfde patroon', () => {
    expect(opnieuw('hartjes')).toEqual(lees('hartjes'));
  });
});
