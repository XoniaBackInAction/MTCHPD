import { useState } from 'react';
import { KLEURLETTERS, type Paletkleur } from './domein/kleuren';
import { schatTapestry } from './domein/garen';
import type { Telpatroon } from './domein/telpatroon';

const MAX_KEER = 30;

type Props = Readonly<{ patroon: Telpatroon; rijenPerMotief: number; kleuren: readonly Paletkleur[] }>;

/** Hoeveel garen je nodig hebt voor het aantal motieven dat je wilt haken. */
export default function Garen({ patroon, rijenPerMotief, kleuren }: Props) {
  const [breed, setBreed] = useState('4');
  const [hoog, setHoog] = useState('4');
  const aantallen = [breed, hoog].map(Number);
  const goed = aantallen.every((n) => Number.isInteger(n) && n >= 1 && n <= MAX_KEER);

  return (
    <section className="stap">
      <h3>Hoeveel garen heb je nodig?</h3>
      <div className="aantallen">
        <label>
          Motieven naast elkaar
          <input type="number" min={1} max={MAX_KEER} value={breed} onChange={(e) => setBreed(e.target.value)} />
        </label>
        <label>
          Motieven boven elkaar
          <input type="number" min={1} max={MAX_KEER} value={hoog} onChange={(e) => setHoog(e.target.value)} />
        </label>
      </div>
      {goed ? (
        <Schatting patroon={patroon} breed={aantallen[0]!} rijen={aantallen[1]! * rijenPerMotief} kleuren={kleuren} />
      ) : (
        <p role="alert">Vul bij allebei een heel getal in van 1 tot en met {MAX_KEER}.</p>
      )}
    </section>
  );
}

function Schatting({ patroon, breed, rijen, kleuren }: Readonly<{ patroon: Telpatroon; breed: number; rijen: number; kleuren: readonly Paletkleur[] }>) {
  const { meters, opzetkleur, breedCm, hoogCm } = schatTapestry(patroon, breed, rijen);
  return (
    <>
      <table className="garen">
        <thead>
          <tr>
            <th>Kleur</th>
            <th>Acryl, haaknaald 3 mm</th>
          </tr>
        </thead>
        <tbody>
          {[...meters].map(([k, m]) => (
            <tr key={k}>
              <td>
                <span className="staal" style={{ background: kleuren[k]!.code }} />
                {KLEURLETTERS[k]}, {kleuren[k]!.naam}
              </td>
              <td>ongeveer {m} meter</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Je werk wordt ongeveer {breedCm} cm breed en {hoogCm[0]} tot {hoogCm[1]} cm hoog. Dat zijn{' '}
        {patroon.rijen[0]!.steken.length * breed} steken en {rijen} rijen, plus een opzetrij in {kleuren[opzetkleur]!.naam}.
      </p>
      <p className="klein">
        Dit is een schatting op basis van proeflapjes, met 10% extra. Haak je los of strak, dan heb je meer of minder nodig.
        Het garen voor een rand zit er niet bij.
      </p>
    </>
  );
}
