import Patroonmaker from './Patroonmaker';

// De homepage: de opening, de patroonmaker en de uitleg over wat de site wel en niet doet.
export default function App() {
  return (
    <>
      <header className="balk">
        <span className="naam">HaakProject</span>
        <span className="status">In de maak</span>
      </header>

      <main>
        <section className="opening">
          <div className="tekst">
            <h1>Van eigen ontwerp naar eerste steek</h1>
            <p className="intro">
              Heb je een plaatje dat je wilt haken? HaakProject kijkt of het geschikt is en maakt er dan een
              haakpatroon van.
            </p>
            <p className="nog-niet">De site is nog in de maak. Een patroon dat zich herhaalt, kun je hieronder al omzetten.</p>
          </div>
          <figure className="lap">
            <div
              className="steken"
              role="img"
              aria-label="Voorbeeld van een haakwerk met een bloemmotief in vier kleuren. Eén motief is omlijnd, eromheen wordt het herhaald."
            >
              <div className="motief"></div>
            </div>
            <figcaption>Voorbeeld: één motief van 14 × 14 steken in 4 kleuren, steeds herhaald.</figcaption>
          </figure>
        </section>

        <Patroonmaker />

        <section className="uitleg">
          <div>
            <h2>Dit krijg je</h2>
            <ul>
              <li>Een patroon van 30 steken breed (of 44 voor meer detail), in maximaal 6 kleuren</li>
              <li>Advies over garen en haaknaald</li>
              <li>Een schatting van hoeveel garen je nodig hebt</li>
            </ul>
          </div>
          <div>
            <h2>Dit doe je zelf</h2>
            <ul>
              <li>Je herhaalt het patroon tot je werk zo groot is als je wilt</li>
              <li>
                Je haakt er zelf een rand omheen. Onze tip: een enveloprand, daarin verdwijnen de losse draadjes aan de
                zijkant. Het garen voor de rand zit niet in de schatting.
              </li>
            </ul>
          </div>
        </section>

        <section className="geschikt">
          <h2>Niet elk plaatje is geschikt om te haken</h2>
          <p>Is dat van jou het niet, dan maken we geen patroon en vertellen we je waarom.</p>
        </section>
      </main>

      <footer>HaakProject.nl</footer>
    </>
  );
}
