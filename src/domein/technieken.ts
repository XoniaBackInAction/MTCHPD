type Techniekgegevens = Readonly<{ id: string; naam: string; uitleg: string }>;

export const TECHNIEKEN = [
  {
    id: 'standaard',
    naam: 'Tapestry',
    uitleg: 'Alleen vasten. De kleur die je niet gebruikt, loopt mee in je steken. Kan met 2 of 3 kleuren in een rij.',
  },
  {
    id: 'overlay',
    naam: 'Overlay mozaïek',
    uitleg: 'Vasten en stokjes, de rijen wisselen om en om van kleur. Bij 3 of meer kleuren lopen er kleuren mee in de rij. De achterkant heeft strepen.',
  },
  {
    id: 'overlay-negatief',
    naam: 'Overlay mozaïek met negatieve steek',
    uitleg: 'Als overlay, maar met een mooiere achterkant. Bij 2 kleuren staat je motief daar omgekeerd. Dikker, en je hebt meer garen nodig.',
  },
  {
    id: 'inset',
    naam: 'Inset mozaïek',
    uitleg: 'Vasten, stokjes en lossen. Je haakt heen en weer. Bij 3 of meer kleuren lopen er kleuren mee in de rij. Aan de achterkant zie je kettingen van lossen.',
  },
] as const satisfies readonly Techniekgegevens[];

export type Techniek = (typeof TECHNIEKEN)[number]['id'];

/**
 * Welke techniek past het best? Overlay raden we alleen aan als het motief er goed in blijft. Zie je de achterkant ook,
 * dan is de negatieve steek de enige met een nette achterkant, maar alleen bij twee kleuren.
 */
export function adviseer(overlayGoed: boolean, zietAchterkant: boolean, aantalKleuren: number): Techniek {
  if (!overlayGoed) return 'standaard';
  if (!zietAchterkant) return 'overlay';
  return aantalKleuren > 2 ? 'standaard' : 'overlay-negatief';
}
