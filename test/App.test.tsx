// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import App from '../src/App';

afterEach(cleanup);

test('de homepage toont de kop', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Van eigen ontwerp naar eerste steek' })).toBeTruthy();
});

test('de homepage heeft dezelfde onderdelen als de oude pagina', () => {
  render(<App />);
  for (const kop of ['Dit krijg je', 'Dit doe je zelf', 'Niet elk plaatje is geschikt om te haken']) {
    expect(screen.getByRole('heading', { level: 2, name: kop })).toBeTruthy();
  }
  expect(screen.getByText('In de maak')).toBeTruthy();
  expect(screen.getByText('De site is nog in de maak. Een patroon dat zich herhaalt, kun je hieronder al omzetten.')).toBeTruthy();
  expect(screen.getByRole('img', { name: /bloemmotief in vier kleuren/ })).toBeTruthy();
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
});

test('de homepage noemt de breedtes en het maximale aantal kleuren', () => {
  render(<App />);
  expect(screen.getByText('Een patroon van 30 steken breed (of 44 voor meer detail), in maximaal 6 kleuren')).toBeTruthy();
});
