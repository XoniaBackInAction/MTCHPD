import { describe, expect, test } from 'vitest';
import { leesPlaatje, type Variant } from '../src/domein/lezen';
import { achterkant, alsMotief, isHaakbaar, langsteKetting, maakInset, maakMozaiek, maakNegatief, maakOverlay, type Mozaiek } from '../src/domein/mozaiek';
import { botsingen } from '../src/domein/overlay';
import { adviseer } from '../src/domein/technieken';
import { patroon } from './patronen';

const varianten = new Map<string, Variant>();
const variant = (naam: string, steken: number) =>
  varianten.get(naam + steken) ?? varianten.set(naam + steken, leesPlaatje(patroon(naam).beeld())!.varianten.find((v) => v.steken === steken)!).get(naam + steken)!;

// Een klein motief dat zo te haken is. De bovenste rij is kleur 0. Rij 2 van boven is kleur 1, met twee stokjes van kleur 0 eroverheen.
const KLEIN: Mozaiek = { vakjes: [[0, 0, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0], [1, 1, 1, 1]], fase: 0, kleuren: [0, 1] };
const soorten = (p: ReturnType<typeof maakOverlay>) => p.rijen.map((r) => r.steken.map((s) => s.soort[0]).join(''));

describe('overlay', () => {
  test('rij 1 en 2 zijn vasten, het motief begint op rij 3, de kleur wisselt elke rij', () => {
    const p = maakOverlay(KLEIN);
    expect([p.rijen.length, p.herhaalVan, p.herhaalTot]).toEqual([6, 3, 6]);
    expect(p.rijen.map((r) => r.kleur)).toEqual([1, 0, 1, 0, 1, 0]);
    expect(soorten(p)).toEqual(['vvvv', 'vvvv', 'vvvv', 'vvvv', 'vvvv', 'svvs']);
  });

  test('een stokje recht boven een stokje kan niet', () => {
    const fout: Mozaiek = { ...KLEIN, vakjes: [[1, 0, 0, 0], [0, 1, 1, 1], [0, 0, 0, 0], [1, 1, 1, 1]] };
    expect(botsingen(fout.vakjes, 0)).toBeGreaterThan(0);
    expect(() => maakOverlay(fout)).toThrow('klopt niet');
  });

  test('nahaken merkt een verkeerd teken op', () => {
    const p = maakOverlay(KLEIN);
    const rijen = p.rijen.map((r) => (r.nummer === 6 ? { ...r, steken: r.steken.map((s, i) => (i === 0 ? { ...s, soort: 'vaste' as const } : s)) } : r));
    expect(isHaakbaar({ ...p, rijen })).toBe(false);
  });

  test.each([['bloemen recht', 30, 28], ['schubben', 44, 20]])('%s op %i steken krijgt een eigen aantal rijen en is na te haken', (naam, steken, rijen) => {
    const v = variant(naam, steken);
    const { mozaiek } = maakMozaiek(v, 'overlay');
    expect(mozaiek!.vakjes.length).toBe(v.tegel.verspringt ? 2 * rijen : rijen);
    expect(botsingen(mozaiek!.vakjes, mozaiek!.fase)).toBe(0);
    const p = maakOverlay(mozaiek!);
    expect(isHaakbaar(p)).toBe(true);
    // Rij 3 tot en met het eind is het motief, van onder naar boven en van rechts naar links.
    expect(p.rijen.slice(2).map((r) => r.steken.map((s) => s.kleur).reverse()).reverse()).toEqual(alsMotief(mozaiek!));
  });

  test('een motief dat al haakbaar is, blijft precies gelijk', () => {
    const v = variant('bloemen recht', 30);
    const { mozaiek } = maakMozaiek(v, 'overlay');
    const zelfde = { ...v, vakjes: alsMotief(mozaiek!), rijen: mozaiek!.vakjes.length };
    expect(alsMotief(maakMozaiek(zelfde, 'overlay').mozaiek!)).toEqual(zelfde.vakjes);
  });

  test('meer dan 2 kleuren kan niet, en een onherkenbaar motief ook niet', () => {
    expect(maakMozaiek(variant('hartjes', 30), 'overlay').reden).toBe('kleuren');
    expect(maakMozaiek(variant('ster in vakjes', 16), 'overlay').reden).toBe('verschil');
  });
});

describe('negatieve steek', () => {
  test('komt waar geen kruisje staat en in de rij eronder wel', () => {
    const p = maakNegatief(maakMozaiek(variant('bloemen recht', 30), 'overlay').mozaiek!);
    p.rijen.slice(1).forEach((rij, r) =>
      rij.steken.forEach(({ soort }, s) => {
        // Rij 3 ligt bij het herhalen op de bovenste rij.
        const onder = (rij.nummer === 3 ? p.rijen.at(-1)! : p.rijen[r]!).steken[s]!.soort;
        expect(soort === 'negatief').toBe(soort !== 'stokje' && onder === 'stokje');
      }),
    );
  });

  test('de achterkant is het omgekeerde van de voorkant, gespiegeld en één rij verschoven', () => {
    const { mozaiek } = maakMozaiek(variant('schubben', 44), 'overlay');
    const voor = alsMotief(mozaiek!);
    const achter = achterkant(maakNegatief(mozaiek!));
    const omgekeerd = voor.map((rij) => [...rij].reverse().map((k) => 1 - k));
    expect(achter).toEqual([...omgekeerd.slice(1), omgekeerd[0]]);
  });
});

describe('inset', () => {
  test('een losse waar de volgende rij een stokje krijgt, en een stokje valt altijd in een vrije steek', () => {
    const p = maakInset(maakMozaiek(variant('schubben', 44), 'inset').mozaiek!);
    const n = p.herhaalTot - p.herhaalVan + 1;
    const rij = (r: number) => p.rijen[r <= p.herhaalTot ? r - 1 : r - n - 1]!.steken;
    for (let r = 1; r <= p.herhaalTot; r++)
      rij(r).forEach(({ soort }, s) => {
        expect(soort === 'losse').toBe(rij(r + 1)[s]!.soort === 'stokje');
        if (soort === 'stokje') {
          expect(rij(r - 1)[s]!.soort).toBe('losse');
          expect(rij(r - 2)[s]!.soort).not.toBe('losse');
        }
      });
    expect(langsteKetting(p)).toBeLessThan(44);
  });

  test('inset krijgt minder rijen dan overlay, want hij rekt meer uit', () => {
    const v = variant('schubben', 44);
    expect(maakMozaiek(v, 'inset').mozaiek!.vakjes.length).toBeLessThan(maakMozaiek(v, 'overlay').mozaiek!.vakjes.length);
  });

  test('een rij met alleen lossen kan niet', () => {
    expect(maakMozaiek(variant('bloemen recht', 44), 'inset').reden).toBe('lossen');
  });
});

test('het advies: tapestry als overlay niet kan, de negatieve steek als je de achterkant ziet', () => {
  expect(adviseer(false, true)).toBe('standaard');
  expect(adviseer(true, false)).toBe('overlay');
  expect(adviseer(true, true)).toBe('overlay-negatief');
});
