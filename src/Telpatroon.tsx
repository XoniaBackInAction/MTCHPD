import { useEffect, useRef } from 'react';
import { KLEURLETTERS, type Paletkleur } from './domein/kleuren';
import type { Steek, Telpatroon as Patroon } from './domein/telpatroon';

const VAK = 24;
const LINKS = 34;
const BOVEN = 22;

/** Het telpatroon is grijs met wit. De lichtste kleur wordt wit, de donkerste het donkerste grijs. Geeft per kleurnummer de tint. */
export function grijstinten({ rijen }: Patroon, kleuren: readonly Paletkleur[]): ReadonlyMap<number, string> {
  const helderheid = (k: number) => [0.3, 0.59, 0.11].reduce((som, deel, i) => som + deel * parseInt(kleuren[k]!.code.slice(1 + 2 * i, 3 + 2 * i), 16), 0);
  const gebruikt = [...new Set(rijen.flatMap((r) => r.steken.map((s) => s.kleur)))].sort((a, b) => helderheid(b) - helderheid(a));
  const donkerste = gebruikt.length > 2 ? 160 : 198;
  return new Map(
    gebruikt.map((k, i) => {
      const grijs = Math.round(255 - ((255 - donkerste) * i) / Math.max(1, gebruikt.length - 1));
      return [k, `rgb(${grijs} ${grijs} ${grijs})`];
    }),
  );
}

// Het teken in een vakje. Een vaste heeft geen teken.
export const TEKENS: Record<Steek, string> = {
  vaste: '',
  stokje: 'M6 6L18 18M18 6L6 18',
  negatief: 'M6 12H18',
  losse: 'M12 7a5 5 0 1 0 .01 0z',
};

type Props = Readonly<{ patroon: Patroon; kleuren: readonly Paletkleur[] }>;

/** Het telpatroon volgens de telregels van Sonia: van rechtsonder naar links en van onder naar boven. */
export default function Telpatroon({ patroon, kleuren }: Props) {
  const { rijen, herhaalVan } = patroon;
  const breed = rijen[0]!.steken.length;
  const hoog = rijen.length;
  const metRijkleur = rijen[0]!.kleuren !== null;
  const tinten = grijstinten(patroon, kleuren);
  const metLetters = tinten.size > 2;
  const rechts = LINKS + breed * VAK;
  const onder = BOVEN + hoog * VAK;
  const breedte = rechts + (metRijkleur ? 50 + 100 * Math.max(...rijen.map((r) => r.kleuren!.length)) : LINKS);
  const hoogte = onder + BOVEN;
  const x = (steek: number) => rechts - steek * VAK; // de linkerkant van steek 1, 2, 3
  const y = (rij: number) => onder - rij * VAK; // de bovenkant van rij 1, 2, 3
  const vijf = (tot: number) => [...new Set([...Array.from({ length: Math.ceil(tot / 5) }, (_, i) => i * 5), tot])];

  // Begin rechtsonder te kijken, want daar begint het haken.
  const kijker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (kijker.current) kijker.current.scrollLeft = kijker.current.scrollWidth;
  }, [breedte]);

  return (
    <div className="telpatroon" ref={kijker} tabIndex={0} role="group" aria-label="Telpatroon, schuif opzij om alles te zien">
      <svg viewBox={`0 0 ${breedte} ${hoogte}`} style={{ width: breedte, minWidth: breedte }} role="img" aria-label={`Telpatroon van ${breed} steken breed en ${hoog} rijen hoog`} textAnchor="middle">
        {rijen.map((rij, r) =>
          rij.steken.map(({ kleur, soort }, s) => (
            <g key={`${r}-${s}`} transform={`translate(${x(s + 1)} ${y(r + 1)})`} data-steek={soort} data-kleur={KLEURLETTERS[kleur]}>
              <rect width={VAK} height={VAK} fill={tinten.get(kleur)} stroke="#8d929c" strokeWidth={0.8} />
              {/* Met een teken erbij schuift de letter naar de hoek, zodat je allebei goed kunt lezen. */}
              {metLetters && (TEKENS[soort] ? <text x={18.5} y={21} fontSize={10} fontWeight={700}>{KLEURLETTERS[kleur]}</text> : <text x={VAK / 2} y={VAK / 2 + 4} fontSize={11}>{KLEURLETTERS[kleur]}</text>)}
              {TEKENS[soort] && <path d={TEKENS[soort]} transform={metLetters ? 'translate(-2.5 -2.5) scale(.88)' : undefined} fill="none" stroke="#000" strokeWidth={soort === 'losse' ? 1.6 : 3} strokeLinecap="round" />}
            </g>
          )),
        )}
        <g fontWeight={700} fontSize={13}>
          {rijen.map((rij, r) => (
            <g key={r}>
              <text x={LINKS / 2 - 1} y={y(r + 1) + VAK / 2 + 5}>{rij.nummer}</text>
              <text x={rechts + LINKS / 2 + 1} y={y(r + 1) + VAK / 2 + 5}>{rij.nummer}</text>
              {rij.kleuren?.map((kleur, i) => (
                <g key={kleur} transform={`translate(${rechts + 36 + 100 * i} ${y(r + 1)})`}>
                  <rect y={3} width={24} height={VAK - 6} fill={tinten.get(kleur)} stroke="#333" />
                  {metLetters && <text x={12} y={VAK / 2 + 4} fontSize={11}>{KLEURLETTERS[kleur]}</text>}
                  <text x={30} y={VAK / 2 + 5} textAnchor="start" fontWeight={500}>{kleuren[kleur]!.naam}</text>
                </g>
              ))}
            </g>
          ))}
        </g>
        <g fontSize={11}>
          {rijen[0]!.steken.map((_, s) => (
            <g key={s}>
              <text x={x(s + 1) + VAK / 2} y={BOVEN - 7}>{s + 1}</text>
              <text x={x(s + 1) + VAK / 2} y={onder + 15}>{s + 1}</text>
            </g>
          ))}
        </g>
        <path d={[...vijf(breed).map((s) => `M${x(s)} ${BOVEN}V${onder}`), ...vijf(hoog).map((r) => `M${LINKS} ${y(r)}H${rechts}`)].join('')} stroke="#000" strokeWidth={2.8} strokeLinecap="square" />
        {herhaalVan > 1 && <path d={`M${LINKS} ${y(herhaalVan - 1)}H${rechts}`} stroke="#000" strokeWidth={6} />}
      </svg>
    </div>
  );
}
