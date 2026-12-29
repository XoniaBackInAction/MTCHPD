import { describe, expect, test } from 'vitest';
import { beeldVanRgba, vergrootKlein, verklein } from '../src/domein/beeld';
import { vindHerhaling } from '../src/domein/herhaling';
import { leesPlaatje } from '../src/domein/lezen';
import { PATRONEN, bloemenstof, STER, patroon, teken, vakplaatje } from './patronen';

describe('de herhaling vinden', () => {
  test.each(PATRONEN.filter((p) => p.herhaling))('$naam', ({ beeld, herhaling }) => {
    const gevonden = vindHerhaling(beeld())!;
    expect(gevonden.verspringt).toBe(herhaling!.verspringt);
    expect(Math.abs(gevonden.breed / herhaling!.breed - 1)).toBeLessThan(0.02);
    expect(Math.abs(gevonden.hoog / herhaling!.hoog - 1)).toBeLessThan(0.02);
  });

  test.each(PATRONEN.filter((p) => !p.herhaling))('$naam heeft er geen', ({ beeld }) => {
    expect(vindHerhaling(beeld())).toBeNull();
  });

  test.each([
    { verspringt: true, breed: 256, hoog: 512 },
    { verspringt: true, breed: 224, hoog: 300 },
    { verspringt: false, breed: 240, hoog: 240 },
  ])('ook als het motief er maar anderhalf keer op staat: $breed bij $hoog, verspringt: $verspringt', ({ verspringt, breed, hoog }) => {
    const gevonden = vindHerhaling(bloemenstof(breed, hoog, verspringt))!;
    expect(gevonden.verspringt).toBe(verspringt);
    expect(Math.abs(gevonden.breed / 160 - 1)).toBeLessThan(0.02);
    expect(Math.abs(gevonden.hoog / (verspringt ? 90 : 160) - 1)).toBeLessThan(0.02);
  });

  test('een motief dat er maar één keer op staat, herhaalt zich niet', () => {
    expect(vindHerhaling(bloemenstof(170, 170, false))).toBeNull();
  });

  test('een effen vlak heeft er geen', () => {
    expect(vindHerhaling(teken(200, 200, () => [90, 90, 90], 1))).toBeNull();
  });

  test('alleen strepen is geen motief', () => {
    expect(vindHerhaling(teken(300, 300, (_, y) => (y % 40 < 20 ? [0, 0, 0] : [255, 255, 255]), 1))).toBeNull();
  });
});

describe('leesPlaatje', () => {
  test('zet het kader om een heel motief', () => {
    const { kader, verspringt } = leesPlaatje(patroon('bloemen recht').beeld())!;
    expect(verspringt).toBe(false);
    expect(kader.breed).toBeCloseTo(0.3, 1);
    expect(kader.links).toBeGreaterThanOrEqual(0);
    expect(kader.links + kader.breed).toBeLessThanOrEqual(1);
  });

  test('het kader snijdt geen bloem door', () => {
    const beeld = patroon('bloemen verspringend').beeld();
    const { kader } = leesPlaatje(beeld)!;
    const links = Math.round(kader.links * beeld.breedte);
    for (let y = kader.boven * beeld.hoogte; y < (kader.boven + kader.hoog) * beeld.hoogte; y++) {
      expect(beeld.rgb[(Math.floor(y) * beeld.breedte + links) * 3 + 2]).toBeCloseTo(255); // wit
    }
  });

  test('leest ook een plaatje van 1 punt per vakje', () => {
    const klein = vakplaatje(STER, { '#': [0, 0, 0], '.': [255, 255, 255] }, 1);
    expect(klein.breedte).toBe(48);
    expect(leesPlaatje(klein)!.kader.breed).toBeCloseTo(1 / 3, 2);
  });
});

describe('beeld', () => {
  test('doorzichtig wordt wit', () => {
    expect([...beeldVanRgba(2, 1, [255, 0, 0, 0, 10, 20, 30, 255]).rgb]).toEqual([255, 255, 255, 10, 20, 30]);
  });

  test('verkleinen middelt en laat een klein plaatje met rust', () => {
    const b = teken(4, 2, (x) => (x < 2 ? [0, 0, 0] : [200, 100, 50]), 1);
    expect(verklein(b, 4)).toBe(b);
    expect([...verklein(b, 2).rgb].map(Math.round)).toEqual([0, 0, 0, 200, 100, 50]);
  });

  test('een klein plaatje wordt groter met scherpe randen', () => {
    const b = teken(2, 1, (x) => (x < 1 ? [0, 0, 0] : [255, 255, 255]), 1);
    const groot = vergrootKlein(b, 6);
    expect([groot.breedte, groot.hoogte]).toEqual([6, 3]);
    expect(new Set(groot.rgb)).toEqual(new Set([0, 255]));
  });
});
