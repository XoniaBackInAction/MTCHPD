import type { Kleurkeuze } from './kleuren';
import type { Raster } from './raster';
import { techniekgegevens, type Techniek } from './technieken';

// Versie 1 kent alleen de vaste.
export type Steek = 'vaste';

/** Wat de haakster krijgt. */
export type Patroon = Readonly<{ raster: Raster; kleuren: Kleurkeuze; techniek: Techniek; steek: Steek }>;

export function maakPatroon(raster: Raster, kleuren: Kleurkeuze, techniek: Techniek): Patroon {
  const { naam, komtLater } = techniekgegevens(techniek);
  if (komtLater) throw new Error(`${naam} komt later`);
  for (const letter of [...new Set(raster.rijen.flat())].sort()) {
    if (!kleuren[letter]) throw new Error(`Kleurletter ${letter} heeft nog geen kleur`);
  }
  return { raster, kleuren, techniek, steek: 'vaste' };
}
