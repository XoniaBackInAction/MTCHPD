import { useId } from 'react';
import type { Paletkleur } from './domein/kleuren';
import type { Vakjes } from './domein/vakjes';

/** Het hele motief: bij verspringen twee lagen, de onderste een half motief opzij. */
export const heelMotief = (vakjes: Vakjes, verspringt: boolean): Vakjes =>
  verspringt ? [...vakjes, ...vakjes.map((rij) => rij.map((_, s) => rij[(s + rij.length / 2) % rij.length]!))] : vakjes;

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

const KEER = 4;

type Props = Readonly<{ vakjes: Vakjes; verspringt: boolean; kleuren: readonly Paletkleur[] }>;

/** Het motief 4 bij 4 herhaald. */
export default function Voorbeeld({ vakjes, verspringt, kleuren }: Props) {
  const id = useId();
  const motief = heelMotief(vakjes, verspringt);
  const breed = motief[0]!.length;
  const hoog = motief.length;
  const lagen = verspringt ? KEER / 2 : KEER;
  return (
    <svg className="voorbeeld" viewBox={`0 0 ${breed * KEER} ${hoog * lagen}`} role="img" aria-label="Je motief, 4 keer naast elkaar en 4 keer boven elkaar" shapeRendering="crispEdges">
      <defs>
        <g id={id}>
          {vormen(motief, kleuren.length).map((d, k) => d && <path key={k} d={d} fill={kleuren[k]!.code} />)}
        </g>
      </defs>
      {Array.from({ length: KEER * lagen }, (_, i) => (
        <use key={i} href={`#${id}`} x={(i % KEER) * breed} y={Math.floor(i / KEER) * hoog} />
      ))}
    </svg>
  );
}
