import { useState, type ChangeEvent } from 'react';

const SOORTEN_BESTAND = ['image/jpeg', 'image/png', 'image/webp'];

// De patroonmaker op de homepage. Stap 1: een plaatje kiezen en tonen.
export default function Patroonmaker() {
  // Het adres van het plaatje in het geheugen van de browser. Het plaatje gaat niet naar de server.
  const [plaatje, setPlaatje] = useState<string | null>(null);

  function kies(event: ChangeEvent<HTMLInputElement>) {
    const bestand = event.target.files?.[0];
    if (!bestand) return;
    if (plaatje) URL.revokeObjectURL(plaatje);
    setPlaatje(URL.createObjectURL(bestand));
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
      {plaatje && (
        <figure className="gekozen">
          <img src={plaatje} alt="Het plaatje dat je hebt gekozen" />
          <figcaption>Dit is je plaatje. Het herkennen van de herhaling komt binnenkort.</figcaption>
        </figure>
      )}
    </section>
  );
}
