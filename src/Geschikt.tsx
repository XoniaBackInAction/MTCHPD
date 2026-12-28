import bloemen from './assets/geschikt/rapport-bloemen-verspringend.webp';
import hartjes from './assets/geschikt/rapport-hartjes.webp';
import schubben from './assets/geschikt/rapport-schubben.webp';
import vijf from './assets/geschikt/rapport-vijf-kleuren-naast-elkaar.webp';
import lijntjes from './assets/geschikt/rapport-fijne-lijntjes.webp';
import los from './assets/geschikt/rapport-losse-bloem.webp';
import kat from './assets/geschikt/figuur-kat.webp';
import konijn from './assets/geschikt/figuur-konijn.webp';
import uil from './assets/geschikt/figuur-uil.webp';
import tulp from './assets/geschikt/figuur-tulp.webp';
import druk from './assets/geschikt/figuur-druk.webp';
import half from './assets/geschikt/figuur-half.webp';
import dun from './assets/geschikt/figuur-dun.webp';
import overloop from './assets/geschikt/figuur-overloop.webp';

type Plaatje = readonly [bron: string, uitleg: string];

function Plaatjes({ kop, plaatjes }: Readonly<{ kop: string; plaatjes: readonly Plaatje[] }>) {
  return (
    <>
      <h3>{kop}</h3>
      <div className="plaatjes">
        {plaatjes.map(([bron, uitleg]) => (
          <figure key={bron}>
            <img src={bron} alt={uitleg} width={480} height={bron === los ? 480 : 972} loading="lazy" />
            <figcaption>{uitleg}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

// De uitleg over geschikte plaatjes, op een eigen pagina zodat de homepage rustig blijft.
export default function Geschikt() {
  return (
    <>
      <header className="balk">
        <a className="naam" href="/">HaakProject</a>
        <span className="status">In de maak</span>
      </header>
      <main className="geschikt">
        <h1>Welk plaatje is geschikt?</h1>
        <p>
          Elk vakje wordt één steek, dus kleine details vallen snel weg. Tip: knijp je ogen half dicht. Zie je nog wat het
          is? Dan is de kans groot dat het lukt.
        </p>
        <p>Boven zie je steeds het plaatje, daaronder hetzelfde plaatje in steken.</p>

        <h2>Rapport: een patroon dat zich herhaalt</h2>
        <p>
          Kies een plaatje waarop het patroon minstens twee keer naast elkaar en twee keer boven elkaar staat, in hooguit 3
          kleuren per rij.
        </p>
        <Plaatjes
          kop="Goed"
          plaatjes={[
            [bloemen, 'Duidelijke figuren die steeds terugkomen'],
            [hartjes, 'Weinig kleuren, duidelijk verschil'],
            [schubben, 'Lijnen die dik genoeg zijn'],
          ]}
        />
        <Plaatjes
          kop="Minder geschikt"
          plaatjes={[
            [vijf, 'Meer dan 3 kleuren naast elkaar'],
            [lijntjes, 'Heel dunne lijntjes'],
            [los, 'Eén losse figuur, dus geen herhaling'],
          ]}
        />
        <p>
          Twijfel je? Probeer het gewoon. Is je plaatje niet geschikt, dan maken we geen patroon en vertellen we je waarom.{' '}
          <a href="/">Kies je plaatje</a>
        </p>

        <h2>
          Figuur: een kat, letter of bloem <em>Komt later</em>
        </h2>
        <p>
          Losse figuren kun je nu nog niet omzetten. Straks kies je een plaatje met één of twee duidelijke figuren, en halen
          we de achtergrond automatisch weg.
        </p>
        <Plaatjes
          kop="Goed"
          plaatjes={[
            [kat, 'Een duidelijke omtrek'],
            [konijn, 'De figuur staat er helemaal op'],
            [uil, 'Grote oren en ogen'],
            [tulp, 'Weinig kleuren, duidelijk verschil'],
          ]}
        />
        <Plaatjes
          kop="Minder geschikt"
          plaatjes={[
            [druk, 'Een drukke foto zonder hoofdfiguur'],
            [half, 'Half achter iets anders'],
            [dun, 'Dunne lijntjes, kleine details'],
            [overloop, 'Kleuren die in elkaar overlopen'],
          ]}
        />
      </main>
      <footer>HaakProject.nl</footer>
    </>
  );
}
