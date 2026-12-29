// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../src/App';
import { leesBestand } from '../src/leesBestand';
import { STER, patroon, teken, vakplaatje } from './patronen';

// Alleen een echte browser kan een bestand openen. Hier zegt de naam wat erin staat.
vi.mock('../src/leesBestand', () => ({ leesBestand: vi.fn() }));
// Hetzelfde plaatje hoeft de tests maar één keer uit te rekenen.
vi.mock('../src/domein/lezen', async (echt) => {
  const module = await echt<typeof import('../src/domein/lezen')>();
  const bewaard = new Map<unknown, unknown>();
  return { ...module, leesPlaatje: (b: never) => bewaard.has(b) ? bewaard.get(b) : bewaard.set(b, module.leesPlaatje(b)).get(b) };
});
vi.mock('../src/domein/mozaiek', async (echt) => {
  const module = await echt<typeof import('../src/domein/mozaiek')>();
  const bewaard = new Map<string, unknown>();
  const maakMozaiek: typeof module.maakMozaiek = (v, t) => {
    const sleutel = t + JSON.stringify(v.vakjes);
    if (!bewaard.has(sleutel)) bewaard.set(sleutel, module.maakMozaiek(v, t));
    return bewaard.get(sleutel) as never;
  };
  return { ...module, maakMozaiek };
});
const BLOEMEN = patroon('bloemen recht').beeld();
const STOF = vakplaatje(STER, { '#': [20, 20, 20], '.': [255, 255, 255] }, 5);
// Vier kleuren in elke rij.
const BONT = vakplaatje(
  STER.map((rij) => rij.replace(/^../, 'ab')),
  { '#': [20, 20, 20], '.': [255, 255, 255], a: [255, 26, 26], b: [31, 31, 204] },
  5,
);
const EFFEN = teken(60, 60, () => [90, 90, 90], 1);

// jsdom kan geen adres voor een bestand maken; de browser wel. Hier is het adres "blob:" plus de bestandsnaam.
beforeEach(() => {
  URL.createObjectURL = vi.fn((bestand) => `blob:${(bestand as File).name}`);
  URL.revokeObjectURL = vi.fn();
  vi.mocked(leesBestand).mockImplementation(async (bestand) => {
    const { name } = bestand as File;
    return name.startsWith('kapot') ? null : name.startsWith('effen') ? EFFEN : name.startsWith('bont') ? BONT : name.startsWith('bloemen') ? BLOEMEN : STOF;
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const png = (naam: string) => new File(['plaatje'], naam, { type: 'image/png' });
const kiezer = () => screen.getByLabelText<HTMLInputElement>(/^Kies een (ander )?plaatje$/);
const gekozen = () => screen.findByAltText<HTMLImageElement>('Het plaatje dat je hebt gekozen');
const kies = (bestand: File) => fireEvent.change(kiezer(), { target: { files: [bestand] } });

test('de patroonmaker staat onder de opening, na het overzicht van de stappen', () => {
  render(<App />);
  const koppen = screen.getAllByRole('heading').map((kop) => kop.textContent);
  expect(koppen.slice(0, 3)).toEqual(['Van eigen ontwerp naar eerste steek', 'In vijf stappen naar je patroon', 'Maak je patroon']);
});

test('voor je begint staan alle vijf de stappen bij elkaar', () => {
  const { container } = render(<App />);
  expect([...container.querySelectorAll('.overzicht strong')].map((el) => el.textContent)).toEqual(['Plaatje', 'Motief', 'Techniek', 'Telpatroon', 'Garen']);
});

test('de voortgangsbalk toont vijf stappen en waar je bent, en staat boven elke stap', async () => {
  const { container } = render(<App />);
  const nu = () => [...container.querySelectorAll('.voortgang [aria-current=step] .stapnaam')].map((li) => li.textContent);
  expect([...container.querySelectorAll('.voortgang .stapnaam')].map((li) => li.textContent)).toEqual(['Plaatje', 'Motief', 'Techniek', 'Telpatroon', 'Garen']);
  expect(nu()).toEqual(['Plaatje']);
  kies(png('stof.png'));
  await screen.findByText('Hoeveel garen heb je nodig?', {}, { timeout: 25_000 });
  expect(nu()).toEqual(['Plaatje', 'Motief', 'Techniek', 'Telpatroon', 'Garen']);
  // Per balk is maar één stap in kleur.
  for (const balk of container.querySelectorAll('.voortgang')) expect(balk.querySelectorAll('.nu')).toHaveLength(1);
  // Een stap die je gehad hebt, is een link terug.
  expect(container.querySelector('#stap-3 .voortgang a')!.getAttribute('href')).toBe('#stap-1');
});

test('rapport is gekozen', () => {
  render(<App />);
  const rapport = screen.getByRole<HTMLInputElement>('radio', { name: /^Rapport/ });
  expect(rapport.checked).toBe(true);
  expect(rapport.disabled).toBe(false);
});

test('figuur is niet te kiezen en toont dat het later komt', () => {
  render(<App />);
  const figuur = screen.getByRole<HTMLInputElement>('radio', { name: /^Figuur.*Komt later/ });
  expect(figuur.checked).toBe(false);
  expect(figuur.disabled).toBe(true);
});

test('de uitleg zegt welk plaatje geschikt is', () => {
  render(<App />);
  expect(screen.getByText(/minstens anderhalf keer naast elkaar en anderhalf keer boven elkaar/)).toBeTruthy();
  expect(screen.getByText(/Duidelijke lijnen en weinig kleuren werken het best/)).toBeTruthy();
});

test('je kunt een JPG, PNG of WebP kiezen en leest dat je plaatje op je eigen apparaat blijft', () => {
  render(<App />);
  expect(kiezer().type).toBe('file');
  expect(kiezer().accept).toBe('image/jpeg,image/png,image/webp');
  expect(screen.getByText('Je plaatje blijft op je eigen apparaat.')).toBeTruthy();
  expect(screen.queryByAltText('Het plaatje dat je hebt gekozen')).toBeNull();
});

test('na het kiezen staat het plaatje op de pagina', async () => {
  render(<App />);
  kies(png('stof.png'));
  expect((await gekozen()).src).toBe('blob:stof.png');
});

test('de site zoekt het stuk dat zich herhaalt en zet er een kader omheen', async () => {
  const { container } = render(<App />);
  kies(png('stof.png'));
  expect(await screen.findByText(/Het stuk in het kader herhaalt zich. De motieven staan recht boven elkaar/)).toBeTruthy();
  const kader = container.querySelector<HTMLElement>('.kader')!;
  expect(Math.round(parseFloat(kader.style.width))).toBe(33);
});

test('zonder herhaling komt er een melding en geen kader', async () => {
  const { container } = render(<App />);
  kies(png('effen.png'));
  expect((await screen.findByRole('alert')).textContent).toMatch(/geen stuk dat zich herhaalt/);
  expect(container.querySelector('.kader')).toBeNull();
});

test('een tweede keuze vervangt het eerste plaatje en ruimt het op', async () => {
  render(<App />);
  kies(png('stof.png'));
  await gekozen();
  kies(png('behang.png'));
  await waitFor(async () => expect((await gekozen()).src).toBe('blob:behang.png'));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:stof.png');
});

test('kies je snel achter elkaar, dan telt de laatste keuze', async () => {
  let klaar = () => {};
  vi.mocked(leesBestand).mockImplementationOnce(() => new Promise((ok) => (klaar = () => ok(STOF))));
  render(<App />);
  kies(png('traag.png'));
  kies(png('snel.png'));
  await gekozen();
  await act(async () => klaar());
  expect((await gekozen()).src).toBe('blob:snel.png');
});

test('het kiezen afbreken laat het plaatje staan', async () => {
  render(<App />);
  kies(png('stof.png'));
  await gekozen();
  fireEvent.change(kiezer(), { target: { files: [] } });
  expect((await gekozen()).src).toBe('blob:stof.png');
});

test('bij het kiezen gaat er niets naar de server', async () => {
  const fetch = vi.fn();
  const XMLHttpRequest = vi.fn();
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('XMLHttpRequest', XMLHttpRequest);
  render(<App />);
  kies(png('stof.png'));
  await gekozen();
  expect(fetch).not.toHaveBeenCalled();
  expect(XMLHttpRequest).not.toHaveBeenCalled();
});

const kleur = (letter: string) => screen.getByLabelText<HTMLSelectElement>(`Kleur ${letter}`);
const vulling = (container: HTMLElement) => [...container.querySelectorAll('.voorbeeld path')].map((p) => p.getAttribute('fill'));

test('het motief staat 4 bij 4 op de pagina, precies zoals de vakjes in het plaatje', async () => {
  const { container } = render(<App />);
  kies(png('stof.png'));
  expect(await screen.findByText(/Eén motief is 16 steken breed en 16 rijen hoog/)).toBeTruthy();
  expect(container.querySelectorAll('.resultaat use')).toHaveLength(16);
  fireEvent.click(screen.getByRole('radio', { name: '30 steken' }));
  expect(screen.getByText(/Eén motief is 30 steken breed en 30 rijen hoog/)).toBeTruthy();
});

test('een andere kleur kiezen past het voorbeeld aan', async () => {
  const { container } = render(<App />);
  kies(png('stof.png'));
  await screen.findByText(/Eén motief is/);
  expect([kleur('A').value, kleur('B').value].sort()).toEqual(['wit', 'zwart']);
  fireEvent.change(kleur('A'), { target: { value: 'mint' } });
  expect(vulling(container)[0]).toBe('#A8E6CF');
  // Je kiest op één tegel, het herhaalde resultaat verandert mee.
  expect(container.querySelector('.naast .tegel path')!.getAttribute('fill')).toBe('#A8E6CF');
  expect(container.querySelectorAll('.naast .voorbeeld')).toHaveLength(0);
});

test('kies je een kleur die al gebruikt wordt, dan ruilen de letters', async () => {
  render(<App />);
  kies(png('stof.png'));
  await screen.findByText(/Eén motief is/);
  const [a, b] = [kleur('A').value, kleur('B').value];
  fireEvent.change(kleur('A'), { target: { value: b } });
  expect([kleur('A').value, kleur('B').value]).toEqual([b, a]);
});

test('een geschikt motief krijgt een goedkeuring', async () => {
  render(<App />);
  kies(png('stof.png'));
  expect(await screen.findByText('Dit motief is geschikt om te haken.')).toBeTruthy();
});

test('alle vier de technieken staan in het menu, met één advies', async () => {
  render(<App />);
  kies(png('stof.png'));
  await screen.findByText('Kies je techniek');
  const menu = screen.getByText('Hoe wil je het haken?').closest('fieldset')!;
  expect([...menu.querySelectorAll('strong')].map((s) => s.textContent)).toEqual([
    'Tapestry', 'Overlay mozaïek', 'Overlay mozaïek met negatieve steek', 'Inset mozaïek',
  ]);
  expect(await screen.findAllByText('Past het best')).toHaveLength(1);
});

test('op 16 steken wordt overlay grof: de site waarschuwt, raadt tapestry aan en laat je zelf kiezen', async () => {
  render(<App />);
  kies(png('stof.png'));
  expect((await screen.findAllByText(/Je motief wordt hier grover/, {}, { timeout: 10_000 })).length).toBeGreaterThan(0);
  expect(screen.getByRole<HTMLInputElement>('radio', { name: /^Tapestry/ }).checked).toBe(true);
  expect(screen.getByRole<HTMLInputElement>('radio', { name: /^Overlay mozaïek Vasten/ }).disabled).toBe(false);
  expect(await screen.findByText(/Lukt niet op 16 steken/, {}, { timeout: 10_000 })).toBeTruthy(); // inset, daar blijft te weinig over
});

test('het advies hangt af van de achterkant en elke techniek heeft een eigen telpatroon', async () => {
  const { container } = render(<App />);
  kies(png('bloemen.png'));
  await screen.findByText('Je telpatroon voor overlay mozaïek', {}, { timeout: 25_000 });
  expect(container.querySelectorAll('.telpatroon [data-steek=stokje]').length).toBeGreaterThan(0);
  expect(container.querySelectorAll('.telpatroon [data-steek=negatief]')).toHaveLength(0);
  fireEvent.click(screen.getByRole('radio', { name: 'Ja' }));
  expect(screen.getByText('Je telpatroon voor overlay mozaïek met negatieve steek')).toBeTruthy();
  expect(container.querySelectorAll('.telpatroon [data-steek=negatief]').length).toBeGreaterThan(0);
  expect(screen.getByText(/En zo de achterkant/)).toBeTruthy();
  // Elke techniek die kan, laat het motief 3 bij 3 zien; de negatieve steek ook de achterkant.
  expect([...container.querySelectorAll('.technieken .soort')].map((s) => s.querySelectorAll('use').length)).toEqual([9, 9, 18, 0]);
  expect(screen.getAllByText(/Kan niet: er zou een rij zijn met alleen lossen/)).toHaveLength(1);
});

test('het telpatroon begint rechtsonder en is gelijk aan het motief', async () => {
  const { container } = render(<App />);
  kies(png('stof.png'));
  await screen.findByText('Je telpatroon voor tapestry');
  const plek = (g: Element) => g.getAttribute('transform')!.match(/[\d.]+/g)!.map(Number);
  const vakjes = [...container.querySelectorAll('.telpatroon [data-steek]')];
  expect(vakjes).toHaveLength(16 * 16);
  // Grijs met wit, welke kleuren je ook kiest.
  fireEvent.change(kleur('A'), { target: { value: 'rood' } });
  expect(new Set([...container.querySelectorAll('.telpatroon [data-steek] rect')].map((r) => r.getAttribute('fill')))).toEqual(new Set(['rgb(255 255 255)', 'rgb(198 198 198)']));
  const [x1, y1] = plek(vakjes[0]!);
  for (const v of vakjes) expect(plek(v)[0]! <= x1! && plek(v)[1]! <= y1!).toBe(true);
});

test('de meters garen passen zich aan het aantal motieven aan', async () => {
  const { container } = render(<App />);
  kies(png('stof.png'));
  await screen.findByText('Hoeveel garen heb je nodig?');
  const meters = () => [...container.querySelectorAll('.garen tbody tr')].map((r) => Number(r.textContent!.match(/ongeveer (\d+) meter/)![1]));
  const eerst = meters();
  expect(eerst).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Motieven naast elkaar'), { target: { value: '8' } });
  meters().forEach((m, i) => expect(m).toBeGreaterThan(eerst[i]!));
  fireEvent.change(screen.getByLabelText('Motieven naast elkaar'), { target: { value: '0' } });
  expect(screen.getByRole('alert').textContent).toMatch(/van 1 tot en met 30/);
});

test('een ongeschikt plaatje wordt afgekeurd met de reden', async () => {
  render(<App />);
  kies(png('bont.png'));
  const melding = await screen.findByRole('alert');
  expect(melding.textContent).toMatch(/niet geschikt, dus we maken er geen patroon van/);
  expect(screen.queryByText('Kies je techniek')).toBeNull();
  expect(melding.textContent).toMatch(/met 4 kleuren. Meer dan 3 kleuren in een rij is niet goed te haken/);
});

const metGrootte = (naam: string, bytes: number) => Object.defineProperty(png(naam), 'size', { value: bytes });
const NIET_TE_OPENEN = 'Dit bestand kunnen we niet openen. Kies een JPG, PNG of WebP.';
const TE_GROOT = 'Dit plaatje is te groot. Kies er een van maximaal 10 MB.';

test.each([
  ['een PDF', new File(['pdf'], 'patroon.pdf', { type: 'application/pdf' }), NIET_TE_OPENEN],
  ['een kapot plaatje', png('kapot.png'), NIET_TE_OPENEN],
  ['een plaatje boven 10 MB', metGrootte('groot.png', 10 * 1024 * 1024 + 1), TE_GROOT],
])('%s geeft een melding en het eerdere plaatje blijft staan', async (_, bestand, melding) => {
  render(<App />);
  kies(png('stof.png'));
  await gekozen();
  kies(bestand);
  expect((await screen.findByRole('alert')).textContent).toBe(melding);
  expect((await gekozen()).src).toBe('blob:stof.png');
});

test('een plaatje van precies 10 MB mag', async () => {
  render(<App />);
  kies(metGrootte('net-goed.png', 10 * 1024 * 1024));
  expect((await gekozen()).src).toBe('blob:net-goed.png');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('na een goed plaatje is de melding weg', async () => {
  render(<App />);
  kies(png('kapot.png'));
  await screen.findByRole('alert');
  kies(png('stof.png'));
  await gekozen();
  expect(screen.queryByRole('alert')).toBeNull();
});
