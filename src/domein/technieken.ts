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
    uitleg: 'Vasten en stokjes, elke rij in één kleur. Kan alleen met 2 kleuren. De achterkant heeft strepen.',
  },
  {
    id: 'overlay-negatief',
    naam: 'Overlay mozaïek met negatieve steek',
    uitleg: 'Als overlay, maar de achterkant toont je motief omgekeerd. Dikker, en je hebt meer garen nodig. Kan alleen met 2 kleuren.',
  },
  {
    id: 'inset',
    naam: 'Inset mozaïek',
    uitleg: 'Vasten, stokjes en lossen. Je haakt heen en weer. Kan alleen met 2 kleuren. Aan de achterkant zie je kettingen van lossen.',
  },
] as const satisfies readonly Techniekgegevens[];

export type Techniek = (typeof TECHNIEKEN)[number]['id'];

/**
 * Welke techniek past het best? Overlay kan alleen als het motief er goed in te haken is. Zie je de achterkant ook,
 * dan is de negatieve steek de enige met een nette achterkant.
 */
export function adviseer(overlayKan: boolean, zietAchterkant: boolean): Techniek {
  if (!overlayKan) return 'standaard';
  return zietAchterkant ? 'overlay-negatief' : 'overlay';
}
