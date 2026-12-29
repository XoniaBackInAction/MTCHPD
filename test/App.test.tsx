// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import Geschikt from '../src/Geschikt';

afterEach(cleanup);

test('de homepage toont de kop', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Van eigen ontwerp naar eerste steek' })).toBeTruthy();
});

test('de homepage heeft alle onderdelen', () => {
  render(<App />);
  for (const kop of ['Dit krijg je', 'Dit doe je zelf']) {
    expect(screen.getByRole('heading', { level: 2, name: kop })).toBeTruthy();
  }
  expect(screen.getByText('In de maak')).toBeTruthy();
  expect(screen.getByText('De site is nog in de maak. Een patroon dat zich herhaalt, kun je hieronder al omzetten.')).toBeTruthy();
  expect(screen.getByRole('img', { name: /bloemmotief in vier kleuren/ })).toBeTruthy();
  expect(document.querySelectorAll('.uitleg li')).toHaveLength(5);
});

test('de homepage noemt de breedtes en het maximale aantal kleuren', () => {
  render(<App />);
  expect(screen.getByText('Een patroon van 30 steken breed (of 44 voor meer detail), in maximaal 6 kleuren')).toBeTruthy();
});

test('de homepage linkt naar de uitleg over geschikte plaatjes, en die pagina linkt terug', () => {
  render(<App />);
  expect(screen.getAllByRole('link', { name: 'Welk plaatje is geschikt?' }).map((a) => a.getAttribute('href'))).toEqual(['/geschikt', '/geschikt']);
  expect(screen.queryAllByRole('img', { name: /duidelijke omtrek/ })).toHaveLength(0);
  cleanup();
  render(<Geschikt />);
  expect(screen.getByRole('heading', { level: 1, name: 'Welk plaatje is geschikt?' })).toBeTruthy();
  expect(screen.getAllByRole('img')).toHaveLength(14);
  expect(screen.getByRole('link', { name: 'Kies je plaatje' }).getAttribute('href')).toBe('/');
});

test('het menu staat op beide pagina\'s en laat zien waar je bent', () => {
  for (const [Pagina, hier] of [[App, 'Maak je patroon'], [Geschikt, 'Welk plaatje is geschikt?']] as const) {
    render(<Pagina />);
    const menu = within(screen.getByRole('navigation', { name: 'Menu' }));
    expect(menu.getAllByRole('link').map((a) => a.textContent)).toEqual(['Maak je patroon', 'Welk plaatje is geschikt?']);
    expect(menu.getByRole('link', { current: 'page' }).textContent).toBe(hier);
    expect(menu.getAllByText('komt later')).toHaveLength(2);
    cleanup();
  }
});
