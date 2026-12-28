type Techniekgegevens = Readonly<{ id: string; naam: string; uitleg: string; komtLater: boolean }>;

// In de volgorde waarin ze gebouwd worden.
export const TECHNIEKEN = [
  {
    id: 'standaard',
    naam: 'Tapestry',
    uitleg: 'Alleen vasten. De kleur die je niet gebruikt, loopt mee in je steken. Kan met 2 of 3 kleuren in een rij.',
    komtLater: false,
  },
  {
    id: 'overlay',
    naam: 'Overlay mozaïek',
    uitleg: 'Vasten en stokjes, elke rij in één kleur. Kan alleen met 2 kleuren. De achterkant heeft strepen.',
    komtLater: true,
  },
  {
    id: 'overlay-negatief',
    naam: 'Overlay mozaïek met negatieve steek',
    uitleg: 'Als overlay, maar de achterkant toont je motief omgekeerd. Dikker, en je hebt meer garen nodig. Kan alleen met 2 kleuren.',
    komtLater: true,
  },
  {
    id: 'inset',
    naam: 'Inset mozaïek',
    uitleg: 'Vasten, stokjes en lossen. Je haakt heen en weer. Kan alleen met 2 kleuren. Aan de achterkant zie je kettingen van lossen.',
    komtLater: true,
  },
] as const satisfies readonly Techniekgegevens[];

export type Techniek = (typeof TECHNIEKEN)[number]['id'];
