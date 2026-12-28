// De patroonmaker op de homepage. Stap 1: kiezen wat voor plaatje je hebt.
export default function Patroonmaker() {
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
    </section>
  );
}
