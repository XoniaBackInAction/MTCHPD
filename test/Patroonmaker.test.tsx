// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import App from '../src/App';

afterEach(cleanup);

test('de patroonmaker staat direct onder de opening', () => {
  render(<App />);
  const koppen = screen.getAllByRole('heading').map((kop) => kop.textContent);
  expect(koppen.slice(0, 2)).toEqual(['Van eigen ontwerp naar eerste steek', 'Maak je patroon']);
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
  expect(screen.getByText(/minstens twee keer naast elkaar en twee keer boven elkaar/)).toBeTruthy();
  expect(screen.getByText(/Duidelijke lijnen en weinig kleuren werken het best/)).toBeTruthy();
});
