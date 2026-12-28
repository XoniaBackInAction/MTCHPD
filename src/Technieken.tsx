import { useMemo, useState } from 'react';
import { KLEURLETTERS, type Paletkleur } from './domein/kleuren';
import type { Variant } from './domein/lezen';
import { TECHNIEKEN, type Techniek } from './domein/technieken';
import { langsteMeeloop, maakTapestry } from './domein/telpatroon';
import { heelMotief } from './domein/vakjes';
import Garen from './Garen';
import Telpatroon, { licht } from './Telpatroon';

type Props = Readonly<{ variant: Variant; verspringt: boolean; kleuren: readonly Paletkleur[] }>;

/** De techniek kiezen en het telpatroon bekijken. */
export default function Technieken({ variant, verspringt, kleuren }: Props) {
  const [gekozen, setGekozen] = useState<Techniek>('standaard');
  const advies: Techniek = 'standaard';
  const patroon = useMemo(() => maakTapestry(heelMotief(variant.vakjes, verspringt)), [variant, verspringt]);
  const gebruikt = [...new Set(variant.vakjes.flat())].sort();
  const { steken } = variant;
  const rijen = patroon.rijen.length;

  return (
    <>
      <section className="stap">
        <h3>Kies je techniek</h3>
        <fieldset className="soorten">
          <legend>Hoe wil je het haken?</legend>
          {TECHNIEKEN.map((t) => (
            <label className="soort" key={t.id}>
              <input type="radio" name="techniek" checked={gekozen === t.id} disabled={t.komtLater} onChange={() => setGekozen(t.id)} />
              <span>
                <strong>{t.naam}</strong> <span>{t.uitleg}</span> {t.komtLater && <em>Komt later</em>}
                {advies === t.id && <em className="best">Past het best</em>}
              </span>
            </label>
          ))}
        </fieldset>
      </section>
      <section className="stap">
        <h3>Je telpatroon</h3>
        <p>Begin rechtsonder. Lees elke rij van rechts naar links, en de rijen van onder naar boven.</p>
        <Telpatroon patroon={patroon} kleuren={kleuren} />
        <ul className="legenda">
          {gebruikt.map((k) => (
            <li key={k}>
              <span className="staal" style={{ background: licht(kleuren[k]!.code) }} />
              {KLEURLETTERS[k]}: een vaste in {kleuren[k]!.naam}
            </li>
          ))}
        </ul>
        <h4>Zo haak je het</h4>
        <ol className="uitvoering">
          <li>Zet {steken} vasten op voor elk motief dat je naast elkaar wilt. Voor 2 motieven zijn dat er {steken * 2}.</li>
          <li>Haak elke rij van rechts naar links, met de goede kant naar je toe. Je keert het werk niet. Begin elke rij rechts met nieuwe draden en hecht links af.</li>
          <li>Leg de kleur die je niet gebruikt op de rij eronder en haak eroverheen. Zo zit hij in je steken verstopt.</li>
          <li>Wisselen van kleur: haak de laatste vaste tot er 2 lussen op je naald staan en haal de nieuwe kleur daardoorheen.</li>
          <li>Haak steek 1 tot en met {steken} steeds opnieuw tot de rij af is. Na rij {rijen} begin je weer bij rij 1.</li>
        </ol>
        <p>
          Een draad loopt hooguit {langsteMeeloop(patroon)} steken achter elkaar mee. Trek hem niet strak. Een vaste is iets
          hoger dan breed, dus je werk wordt wat langer dan op het scherm. Haak eerst een proeflapje.
        </p>
      </section>
      <Garen patroon={patroon} rijenPerMotief={variant.rijen} kleuren={kleuren} />
    </>
  );
}
