import { useRef, useState, type ChangeEvent } from 'react';
import { leesBestand } from './leesBestand';
import Motief from './Motief';
import { reken } from './rekenen';
import Stap, { Overzicht } from './Stap';
import type { Uitkomst } from './domein/lezen';

const SOORTEN_BESTAND = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
const NIET_TE_OPENEN = 'Dit bestand kunnen we niet openen. Kies een JPG, PNG of WebP.';
const TE_GROOT = 'Dit plaatje is te groot. Kies er een van maximaal 10 MB.';

const GEEN_HERHALING =
  'We vinden in dit plaatje geen stuk dat zich herhaalt. Kies een plaatje waarop het patroon minstens anderhalf keer naast elkaar en anderhalf keer boven elkaar staat.';
const REKENEN_MISLUKT = 'Het rekenen is niet gelukt. Kies het plaatje nog een keer.';

type Gekozen = Readonly<{
  /** Het adres van het plaatje in het geheugen van de browser. Het plaatje gaat niet naar de server. */
  adres: string;
  stand: 'zoeken' | 'gevonden' | 'geen' | 'mislukt';
  uitkomst: Uitkomst | null;
}>;

const procent = (deel: number) => `${deel * 100}%`;

// De patroonmaker op de homepage. Een plaatje kiezen en de herhaling erin vinden.
export default function Patroonmaker() {
  const [plaatje, setPlaatje] = useState<Gekozen | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const huidig = useRef<string | null>(null);
  const keuze = useRef(0);

  async function kies(event: ChangeEvent<HTMLInputElement>) {
    const bestand = event.target.files?.[0];
    if (!bestand) return;
    const dezeKeuze = ++keuze.current;
    event.target.value = ''; // anders doet hetzelfde bestand nog een keer kiezen niets

    if (!SOORTEN_BESTAND.includes(bestand.type)) return setMelding(NIET_TE_OPENEN);
    if (bestand.size > MAX_BYTES) return setMelding(TE_GROOT);

    const beeld = await leesBestand(bestand);
    // Is er intussen iets anders gekozen, dan telt deze keuze niet meer.
    if (dezeKeuze !== keuze.current) return;
    if (!beeld) return setMelding(NIET_TE_OPENEN);

    if (huidig.current) URL.revokeObjectURL(huidig.current);
    const adres = URL.createObjectURL(bestand);
    huidig.current = adres;
    setMelding(null);
    setPlaatje({ adres, stand: 'zoeken', uitkomst: null });
    try {
      const uitkomst = await reken('leesPlaatje', beeld);
      if (isHuidig(adres)) setPlaatje({ adres, stand: uitkomst ? 'gevonden' : 'geen', uitkomst });
    } catch {
      if (isHuidig(adres)) setPlaatje({ adres, stand: 'mislukt', uitkomst: null });
    }
  }
  const isHuidig = (adres: string) => huidig.current === adres;
  const kader = plaatje?.uitkomst?.kader;

  return (
    <div className="maker">
      <Overzicht />
      <Stap nr={1} kop={<h2>Maak je patroon</h2>}>
      <fieldset className="soorten">
        <legend>Wat voor plaatje heb je?</legend>
        <label className="soort">
          <input type="radio" name="soort" value="rapport" defaultChecked />
          <span>
            <strong>Rapport</strong> <span>Een patroon dat steeds herhaalt, zoals een stof of behang.</span>
          </span>
        </label>
        <label className="soort">
          <input type="radio" name="soort" value="figuur" disabled />
          <span>
            <strong>Figuur</strong> <span>Een kat, letter of bloem.</span> <em>Komt later</em>
          </span>
        </label>
      </fieldset>
      <p>
        Kies een plaatje waarop het patroon minstens anderhalf keer naast elkaar en anderhalf keer boven elkaar staat. Duidelijke
        lijnen en weinig kleuren werken het best. <a href="/geschikt">Welk plaatje is geschikt?</a>
      </p>
      <label className="knop">
        <input type="file" accept={SOORTEN_BESTAND.join(',')} onChange={kies} />
        {plaatje ? 'Kies een ander plaatje' : 'Kies een plaatje'}
      </label>
      <p className="klein">Je plaatje blijft op je eigen apparaat.</p>
      {melding && (
        <p className="melding" role="alert">
          {melding}
        </p>
      )}
      {plaatje && (
        <figure className="gekozen">
          <div className="lijst">
            <img src={plaatje.adres} alt="Het plaatje dat je hebt gekozen" />
            {kader && (
              <span
                className="kader"
                style={{ left: procent(kader.links), top: procent(kader.boven), width: procent(kader.breed), height: procent(kader.hoog) }}
              />
            )}
          </div>
          <figcaption role="status">
            {plaatje.stand === 'zoeken' && (
              <>
                We zoeken het stuk dat zich herhaalt. Dat duurt een paar tellen.
                <span className="bezig" />
              </>
            )}
            {plaatje.stand === 'gevonden' &&
              `Het stuk in het kader herhaalt zich. ${
                plaatje.uitkomst!.verspringt ? 'Elke laag ligt een half motief opzij.' : 'De motieven staan recht boven elkaar.'
              }`}
          </figcaption>
        </figure>
      )}
      {plaatje?.stand === 'geen' && <p className="melding" role="alert">{GEEN_HERHALING}</p>}
      {plaatje?.stand === 'mislukt' && <p className="melding" role="alert">{REKENEN_MISLUKT}</p>}
      </Stap>
      {plaatje?.uitkomst && <Motief key={plaatje.adres} uitkomst={plaatje.uitkomst} />}
    </div>
  );
}
