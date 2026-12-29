import { useEffect, useRef } from 'react';
import { KLEURLETTERS, type Paletkleur } from './domein/kleuren';
import type { Steek, Telpatroon as Patroon } from './domein/telpatroon';

const VAK = 24;
const LINKS = 34;
const BOVEN = 22;

/** Dezelfde kleur, maar licht, zodat je de tekens en lijnen goed ziet. */
export function licht(code: string): string {
  const deel = code === '#1A1A1A' ? 0.74 : 0.5; // zwart wordt lichtgrijs
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(code.slice(i, i + 2), 16) * (1 - deel) + 255 * deel).toString(16).padStart(2, '0')).join('')}`;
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
  const metRijkleur = rijen[0]!.kleur !== null;
  const metLetters = new Set(rijen.flatMap((r) => r.steken.map((s) => s.kleur))).size > 2;
  const rechts = LINKS + breed * VAK;
  const onder = BOVEN + hoog * VAK;
  const breedte = rechts + (metRijkleur ? 150 : LINKS);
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
              <rect width={VAK} height={VAK} fill={licht(kleuren[kleur]!.code)} stroke="#8d929c" strokeWidth={0.8} />
              {metLetters && <text x={VAK / 2} y={VAK / 2 + 4} fontSize={11}>{KLEURLETTERS[kleur]}</text>}
              {TEKENS[soort] && <path d={TEKENS[soort]} fill="none" stroke="#000" strokeWidth={soort === 'losse' ? 1.6 : 3} strokeLinecap="round" />}
            </g>
          )),
        )}
        <g fontWeight={700} fontSize={13}>
          {rijen.map((rij, r) => (
            <g key={r}>
              <text x={LINKS / 2 - 1} y={y(r + 1) + VAK / 2 + 5}>{rij.nummer}</text>
              <text x={rechts + LINKS / 2 + 1} y={y(r + 1) + VAK / 2 + 5}>{rij.nummer}</text>
              {rij.kleur !== null && (
                <>
                  <rect x={rechts + 36} y={y(r + 1) + 3} width={24} height={VAK - 6} fill={kleuren[rij.kleur]!.code} stroke="#333" />
                  <text x={rechts + 66} y={y(r + 1) + VAK / 2 + 5} textAnchor="start" fontWeight={500}>{kleuren[rij.kleur]!.naam}</text>
                </>
              )}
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
        {herhaalVan > 1 && <path d={`M${LINKS} ${y(herhaalVan - 1)}H${rechts}`} stroke="#a82a4d" strokeWidth={4} />}
      </svg>
    </div>
  );
}
