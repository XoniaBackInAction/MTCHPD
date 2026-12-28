// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App';

// jsdom kan geen adres voor een bestand maken; de browser wel. Hier is het adres "blob:" plus de bestandsnaam.
beforeEach(() => {
  URL.createObjectURL = vi.fn((bestand) => `blob:${(bestand as File).name}`);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const png = (naam: string) => new File(['plaatje'], naam, { type: 'image/png' });
const kiezer = () => screen.getByLabelText<HTMLInputElement>(/^Kies een (ander )?plaatje$/);
const kies = (bestand: File) => fireEvent.change(kiezer(), { target: { files: [bestand] } });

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

test('je kunt een JPG, PNG of WebP kiezen en leest dat je plaatje op je eigen apparaat blijft', () => {
  render(<App />);
  expect(kiezer().type).toBe('file');
  expect(kiezer().accept).toBe('image/jpeg,image/png,image/webp');
  expect(screen.getByText('Je plaatje blijft op je eigen apparaat.')).toBeTruthy();
  expect(screen.queryByAltText('Het plaatje dat je hebt gekozen')).toBeNull();
});

test('na het kiezen staat het plaatje op de pagina', () => {
  render(<App />);
  kies(png('stof.png'));
  expect(screen.getByAltText<HTMLImageElement>('Het plaatje dat je hebt gekozen').src).toBe('blob:stof.png');
  expect(screen.getByText('Dit is je plaatje. Het herkennen van de herhaling komt binnenkort.')).toBeTruthy();
});

test('een tweede keuze vervangt het eerste plaatje en ruimt het op', () => {
  render(<App />);
  kies(png('stof.png'));
  kies(png('behang.png'));
  const plaatjes = screen.getAllByAltText<HTMLImageElement>('Het plaatje dat je hebt gekozen');
  expect(plaatjes.map((p) => p.src)).toEqual(['blob:behang.png']);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:stof.png');
});

test('het kiezen afbreken laat het plaatje staan', () => {
  render(<App />);
  kies(png('stof.png'));
  fireEvent.change(kiezer(), { target: { files: [] } });
  expect(screen.getByAltText<HTMLImageElement>('Het plaatje dat je hebt gekozen').src).toBe('blob:stof.png');
});

test('bij het kiezen gaat er niets naar de server', () => {
  const fetch = vi.fn();
  const XMLHttpRequest = vi.fn();
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('XMLHttpRequest', XMLHttpRequest);
  render(<App />);
  kies(png('stof.png'));
  expect(fetch).not.toHaveBeenCalled();
  expect(XMLHttpRequest).not.toHaveBeenCalled();
});
