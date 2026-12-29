import type { ReactNode } from 'react';

type Stapgegevens = Readonly<{ naam: string; uitleg: string; icoon: ReactNode }>;

// De iconen zijn getekend op 48 bij 48 en nemen de tekstkleur over.
const STAPPEN: readonly Stapgegevens[] = [
  {
    naam: 'Plaatje',
    uitleg: 'Je kiest een plaatje van je eigen apparaat.',
    icoon: (
      <>
        <rect x="8" y="10" width="32" height="28" rx="3" />
        <circle cx="17" cy="19" r="3" fill="currentColor" stroke="none" />
        <path d="M9 34l9-9 6 6 7-9 8 9" />
      </>
    ),
  },
  {
    naam: 'Motief',
    uitleg: 'Je ziet het in steken en kiest je kleuren.',
    // Een bloem van vakjes, zoals het motief op de homepage.
    icoon: (
      <path
        stroke="none"
        fill="currentColor"
        d="M20 6h8v8h-8zM12 12h6v6h-6zM30 12h6v6h-6zM6 20h8v8H6zM34 20h8v8h-8zM12 30h6v6h-6zM30 30h6v6h-6zM20 34h8v8h-8zM18 18h12v12H18z"
      />
    ),
  },
  {
    naam: 'Techniek',
    uitleg: 'Je kiest hoe je het haakt, met ons advies.',
    // Een haaknaald.
    icoon: (
      <>
        <path strokeWidth="4.5" d="M10 38L33 15" />
        <path d="M33 15c3-3 5-6 3-8s-6 0-8 3" />
        <path strokeWidth="7" d="M16 32l5-5" />
      </>
    ),
  },
  {
    naam: 'Telpatroon',
    uitleg: 'Je krijgt een patroon om van te haken.',
    icoon: (
      <>
        <path d="M8 8h32v32H8zM8 24h32M24 8v32" />
        <path strokeWidth="2.6" d="M12.5 12.5l7 7M19.5 12.5l-7 7M28.5 28.5l7 7M35.5 28.5l-7 7" />
      </>
    ),
  },
  {
    naam: 'Garen',
    uitleg: 'Je ziet hoeveel meter je per kleur nodig hebt.',
    // Een bol garen met een losse draad.
    icoon: (
      <>
        <circle cx="22" cy="22" r="14" />
        <path d="M11 14c8 0 17 6 20 17M9 22c6 0 12 4 15 13M19 9c8 2 14 8 16 15M30 34c4 5 8 6 12 4" />
      </>
    ),
  },
];

/** Eén stap als lint met een pijlpunt: de naam op een kaartje, het icoon in het midden, het nummer in de punt. */
function Lint({ nr, uitleg }: Readonly<{ nr: number; uitleg?: boolean }>) {
  const stap = STAPPEN[nr - 1]!;
  return (
    <>
      <span className="strook" />
      <span className="vouw" />
      <strong className="stapnaam">{stap.naam}</strong>
      <span className="paneel">
        <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {stap.icoon}
        </svg>
      </span>
      <span className="nummer" aria-hidden="true">{`0${nr}`}</span>
      {uitleg && <span className="stapuitleg">{stap.uitleg}</span>}
    </>
  );
}

/** Alle stappen bij elkaar, in kleur, voordat je begint. */
export function Overzicht() {
  return (
    <section className="overzicht">
      <h2>In vijf stappen naar je patroon</h2>
      <ol className="linten">
        {STAPPEN.map(({ naam }, i) => (
          <li key={naam} data-stap={i + 1}>
            <span className="lint">
              <Lint nr={i + 1} uitleg />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** De balk boven een stap: alleen waar je bent is in kleur, de andere stappen zijn zwart-wit. */
function Voortgang({ nu }: Readonly<{ nu: number }>) {
  return (
    <ol className="linten voortgang" aria-label="Stappen">
      {STAPPEN.map(({ naam }, i) => {
        const nr = i + 1;
        return (
          <li key={naam} className={nr === nu ? 'nu' : undefined} data-stap={nr} aria-current={nr === nu ? 'step' : undefined}>
            {nr < nu ? (
              <a className="lint" href={`#stap-${nr}`}>
                <Lint nr={nr} />
              </a>
            ) : (
              <span className="lint">
                <Lint nr={nr} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Eén stap van de patroonmaker, met een eigen kleur en de voortgangsbalk erboven. */
export default function Stap({ nr, kop, children }: Readonly<{ nr: number; kop: ReactNode; children: ReactNode }>) {
  return (
    <section className="stap" id={`stap-${nr}`} data-stap={nr}>
      <Voortgang nu={nr} />
      {kop}
      {children}
    </section>
  );
}
