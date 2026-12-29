import { useId } from 'react';
import type { Paletkleur } from './domein/kleuren';
import { heelMotief, type Vakjes } from './domein/vakjes';

/** Per kleur één vorm: alle vakjes van die kleur, aaneengesloten stukken in een rij als één blok. */
export function vormen(vakjes: Vakjes, aantal: number): string[] {
  const d = new Array<string>(aantal).fill('');
  vakjes.forEach((rij, r) => {
    for (let s = 0; s < rij.length; ) {
      let n = 1;
      while (rij[s + n] === rij[s]) n++;
      d[rij[s]!] += `M${s} ${r}h${n}v1h-${n}z`;
      s += n;
    }
  });
  return d;
}

/** Eén tegel: het motief één keer. */
export function Tegel({ vakjes, kleuren, rijhoogte = 1, naam }: Readonly<{ vakjes: Vakjes; kleuren: readonly Paletkleur[]; rijhoogte?: number; naam?: string }>) {
  return (
    <svg className="tegel" viewBox={`0 0 ${vakjes[0]!.length} ${vakjes.length * rijhoogte}`} role={naam && 'img'} aria-label={naam} aria-hidden={!naam} shapeRendering="crispEdges">
      <g transform={`scale(1 ${rijhoogte})`}>{vormen(vakjes, kleuren.length).map((d, k) => d && <path key={k} d={d} fill={kleuren[k]!.code} />)}</g>
    </svg>
  );
}

const KEER = 4;

type Props = Readonly<{ vakjes: Vakjes; verspringt: boolean; kleuren: readonly Paletkleur[]; rijhoogte?: number; laaghoogte?: number; naam?: string }>;

/** Het motief 4 bij 4 herhaald. */
export default function Voorbeeld({ vakjes, verspringt, kleuren, rijhoogte = 1, laaghoogte = vakjes.length, naam = 'Je motief' }: Props) {
  const id = useId();
  const motief = heelMotief(vakjes, verspringt);
  const breed = motief[0]!.length;
  const hoog = motief.length;
  const lagen = verspringt ? KEER / 2 : Math.max(1, Math.round((KEER * laaghoogte) / hoog));
  return (
    <svg className="voorbeeld" viewBox={`0 0 ${breed * KEER} ${hoog * lagen * rijhoogte}`} role="img" aria-label={`${naam}, 4 keer naast elkaar en 4 keer boven elkaar`} shapeRendering="crispEdges">
      <defs>
        <g id={id} transform={`scale(1 ${rijhoogte})`}>
          {vormen(motief, kleuren.length).map((d, k) => d && <path key={k} d={d} fill={kleuren[k]!.code} />)}
        </g>
      </defs>
      {Array.from({ length: KEER * lagen }, (_, i) => (
        <use key={i} href={`#${id}`} x={(i % KEER) * breed} y={Math.floor(i / KEER) * hoog * rijhoogte} />
      ))}
    </svg>
  );
}
