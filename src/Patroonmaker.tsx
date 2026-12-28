import { useRef, useState, type ChangeEvent } from 'react';

const SOORTEN_BESTAND = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
const NIET_TE_OPENEN = 'Dit bestand kunnen we niet openen. Kies een JPG, PNG of WebP.';
const TE_GROOT = 'Dit plaatje is te groot. Kies er een van maximaal 10 MB.';

/** Probeert het plaatje echt te openen, want een kapot bestand kan toch .png heten. */
async function isTeOpenen(adres: string): Promise<boolean> {
  const img = new Image();
  img.src = adres;
  return img.decode().then(() => true, () => false);
}

// De patroonmaker op de homepage. Stap 1: een plaatje kiezen en tonen.
export default function Patroonmaker() {
  // Het adres van het plaatje in het geheugen van de browser. Het plaatje gaat niet naar de server.
  const [plaatje, setPlaatje] = useState<string | null>(null);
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

    const adres = URL.createObjectURL(bestand);
    const goed = await isTeOpenen(adres);
    // Is er intussen iets anders gekozen, dan telt deze keuze niet meer.
    if (!goed || dezeKeuze !== keuze.current) {
      URL.revokeObjectURL(adres);
      if (dezeKeuze === keuze.current) setMelding(NIET_TE_OPENEN);
      return;
    }
    if (huidig.current) URL.revokeObjectURL(huidig.current);
    huidig.current = adres;
    setPlaatje(adres);
    setMelding(null);
  }

  return (
    <section className="maker">
      <h2>Maak je patroon</h2>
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
        Kies een plaatje waarop het patroon minstens twee keer naast elkaar en twee keer boven elkaar staat. Duidelijke
        lijnen en weinig kleuren werken het best.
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
          <img src={plaatje} alt="Het plaatje dat je hebt gekozen" />
          <figcaption>Dit is je plaatje. Het herkennen van de herhaling komt binnenkort.</figcaption>
        </figure>
      )}
    </section>
  );
}
