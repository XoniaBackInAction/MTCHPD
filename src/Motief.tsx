import { useMemo, useState } from 'react';
import { KLEURLETTERS, PALET, type Paletkleur } from './domein/kleuren';
import { beoordeel } from './domein/geschikt';
import type { Uitkomst, Variant } from './domein/lezen';
import Stap from './Stap';
import Technieken from './Technieken';
import Voorbeeld, { Tegel } from './Voorbeeld';

const gebruikt = (variant: Variant) => new Set(variant.vakjes.flat());

/** Het motief in steken: de breedte kiezen, de kleuren kiezen en het voorbeeld bekijken. */
export default function Motief({ uitkomst }: Readonly<{ uitkomst: Uitkomst }>) {
  const oordeel = useMemo(() => beoordeel(uitkomst), [uitkomst]);
  const [nummer, setNummer] = useState(oordeel.advies ?? 0);
  const [kleuren, setKleuren] = useState(uitkomst.kleuren);
  const variant = uitkomst.varianten[nummer]!;

  const redenen = oordeel.perVariant[nummer]!;
  const kanWel = oordeel.advies === null ? null : uitkomst.varianten[oordeel.advies]!;

  /** Had een andere letter deze kleur al, dan ruilen ze. Zo blijven alle letters verschillend. */
  function kiesKleur(letter: number, kleur: Paletkleur) {
    setKleuren(kleuren.map((k, i) => (i === letter ? kleur : k === kleur ? kleuren[letter]! : k)));
  }

  return (
    <>
    <Stap nr={2} kop={<h3>Je motief in steken</h3>}>
      {redenen.length > 0 ? (
        <div className="afgekeurd" role="alert">
          <p>
            <strong>
              {kanWel ? `Dit lukt niet op ${variant.steken} steken. Kies ${kanWel.steken} steken, dat kan wel.` : 'Dit plaatje is niet geschikt, dus we maken er geen patroon van.'}
            </strong>
          </p>
          {redenen.map((r) => <p key={r}>{r}</p>)}
        </div>
      ) : (
        <p>
          {oordeel.advies! > 0 && nummer === oordeel.advies
            ? `Dit motief is geschikt op ${variant.steken} steken. Smaller lukt niet.`
            : 'Dit motief is geschikt om te haken.'}
        </p>
      )}
      <div className="naast">
        <figure>
          <Tegel vakjes={variant.vakjes} kleuren={kleuren} naam="Eén motief" />
          <figcaption>
            Eén motief is {variant.steken} steken breed en {variant.rijen} rijen hoog.
          </figcaption>
        </figure>
        <div className="keuzes">
          <fieldset>
            <legend>Hoe breed wordt één motief?</legend>
            {uitkomst.varianten.map((v, i) => (
              <label key={v.steken}>
                <input type="radio" name="breedte" checked={i === nummer} onChange={() => setNummer(i)} />
                <span>
                  {v.steken} steken{v.precies ? ', precies zoals de vakjes in je plaatje' : v.steken === 44 ? ', fijner' : ''}
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Welke kleuren?</legend>
            {kleuren.map(
              (kleur, k) =>
                gebruikt(variant).has(k) && (
                  <label key={k}>
                    <strong>{KLEURLETTERS[k]}</strong>
                    <span className="staal" style={{ background: kleur.code }} />
                    <select aria-label={`Kleur ${KLEURLETTERS[k]}`} value={kleur.naam} onChange={(e) => kiesKleur(k, PALET.find((p) => p.naam === e.target.value)!)}>
                      {PALET.map((p) => <option key={p.naam}>{p.naam}</option>)}
                    </select>
                  </label>
                ),
            )}
          </fieldset>
        </div>
      </div>
      <h4>Zo ziet het er herhaald uit</h4>
      <figure className="resultaat">
        <Voorbeeld vakjes={variant.vakjes} verspringt={uitkomst.verspringt} kleuren={kleuren} />
        <figcaption>Je motief, 4 bij 4.</figcaption>
      </figure>
    </Stap>
    {redenen.length === 0 && <Technieken key={variant.steken} variant={variant} verspringt={uitkomst.verspringt} kleuren={kleuren} />}
    </>
  );
}
