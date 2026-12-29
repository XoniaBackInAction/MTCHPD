import { KLEURLETTERS, type Paletkleur } from './domein/kleuren';
import { langsteKetting } from './domein/mozaiek';
import type { Techniek } from './domein/technieken';
import { langsteMeeloop, type Steek, type Telpatroon } from './domein/telpatroon';
import { TEKENS, grijstinten } from './Telpatroon';

type Props = Readonly<{ techniek: Techniek; patroon: Telpatroon; kleuren: readonly Paletkleur[] }>;

const BETEKENIS: Record<Exclude<Techniek, 'standaard'>, readonly (readonly [Steek, string])[]> = {
  overlay: [
    ['stokje', 'een stokje aan de voorkant, in de voorste lus van de steek 2 rijen lager. Sla de steek erachter over.'],
    ['vaste', 'een vaste in de achterste lus.'],
  ],
  'overlay-negatief': [
    ['stokje', 'een stokje aan de voorkant, in de voorste lus van de steek 2 rijen lager. Sla de steek erachter over.'],
    ['negatief', 'de negatieve steek: een verlengd stokje aan de achterkant. Je hebt 4 lussen op je naald en haalt 3 keer door.'],
    ['vaste', 'een vaste in de achterste lus.'],
  ],
  inset: [
    ['stokje', 'een stokje, voor de lossen langs, in de vrije steek 2 rijen lager.'],
    ['losse', 'een losse. Sla de steek eronder over.'],
    ['vaste', 'een vaste.'],
  ],
};

/** Wat de tekens betekenen en hoe je het telpatroon haakt. */
export default function Uitvoering({ techniek, patroon, kleuren }: Props) {
  return techniek === 'standaard' ? <Tapestry patroon={patroon} kleuren={kleuren} /> : <Mozaiek techniek={techniek} patroon={patroon} kleuren={kleuren} />;
}

function Tapestry({ patroon, kleuren }: Omit<Props, 'techniek'>) {
  const tinten = grijstinten(patroon, kleuren);
  const steken = patroon.rijen[0]!.steken.length;
  return (
    <>
      <ul className="legenda">
        {[...tinten.keys()].sort().map((k) => (
          <li key={k}>
            <span className="staal" style={{ background: tinten.get(k) }} />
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
        <li>Haak steek 1 tot en met {steken} steeds opnieuw tot de rij af is. Na rij {patroon.rijen.length} begin je weer bij rij 1.</li>
      </ol>
      <p>
        Een draad loopt hooguit {langsteMeeloop(patroon)} steken achter elkaar mee. Trek hem niet strak, anders trekt je werk
        krom. Haak eerst een proeflapje.
      </p>
    </>
  );
}

function Mozaiek({ techniek, patroon, kleuren }: Props & { techniek: Exclude<Techniek, 'standaard'> }) {
  const { rijen, herhaalVan, herhaalTot } = patroon;
  const steken = rijen[0]!.steken.length;
  const veel = rijen.some((r) => r.kleuren!.length > 1);
  /** De kleuren van een soort rij. Rij 1 staat voor de oneven rijen, rij 2 voor de even rijen. */
  const naam = (rij: 1 | 2) =>
    [...new Set(rijen.filter((r) => r.nummer % 2 === rij % 2).flatMap((r) => r.kleuren!))].sort((a, b) => a - b).map((k) => kleuren[k]!.naam).join(' en ');
  const inset = techniek === 'inset';
  return (
    <>
      <ul className="legenda">
        {[...grijstinten(patroon, kleuren)].reverse().map(([k, tint]) => (
          <li key={k}>
            <span className="staal" style={{ background: tint }} />
            {veel ? `Vakje met ${KLEURLETTERS[k]}` : `${tint === 'rgb(255 255 255)' ? 'Wit' : 'Grijs'} vakje`}: {kleuren[k]!.naam}
          </li>
        ))}
        {BETEKENIS[techniek].map(([soort, uitleg]) => (
          <li key={soort}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={TEKENS[soort]} fill="none" stroke="#000" strokeWidth={soort === 'losse' ? 1.6 : 3} strokeLinecap="round" />
            </svg>
            <span>
              {{ stokje: 'Kruisje', negatief: 'Streepje', losse: 'Rondje', vaste: 'Leeg' }[soort]}: {uitleg}
            </span>
          </li>
        ))}
      </ul>
      <p>
        De kleur van een vakje is wat je straks ziet. Met welke {veel ? 'kleuren' : 'kleur'} je de rij haakt, staat rechts. Een stokje valt over de
        rij eronder, dus een vakje krijgt soms pas zijn goede kleur als de volgende rij af is.
      </p>
      <h4>Zo haak je het</h4>
      <ol className="uitvoering">
        <li>
          Rij 1{veel ? '' : `, ${naam(1)}`}: zet {steken} vasten op voor elk motief dat je naast elkaar wilt, plus 2 kantsteken. Voor 2 motieven zijn
          dat er {steken * 2 + 2}. De eerste en laatste steek van elke rij is altijd een gewone vaste.
        </li>
        {inset ? (
          <>
            <li>Elke rij van het telpatroon haak je heen en terug in dezelfde {veel ? 'kleuren' : 'kleur'}. Heen volg je het telpatroon van rechts naar links.</li>
            <li>Terug haak je een vaste op elke vaste en op elk stokje. Boven lossen haak je weer evenveel lossen.</li>
          </>
        ) : (
          <li>Haak elke rij van rechts naar links, met de goede kant naar je toe. Je keert het werk niet. Begin elke rij rechts met {veel ? 'nieuwe draden' : 'een nieuwe draad'} en hecht links af.</li>
        )}
        <li>De kleuren wisselen per rij: oneven rijen zijn {naam(1)}, even rijen {naam(2)}.</li>
        {veel && (
          <>
            <li>
              Staan er rechts meer kleuren bij een rij, dan wissel je binnen de rij. Leg de kleur die je niet gebruikt op de rij eronder en
              haak eroverheen, zoals bij tapestry.
            </li>
            <li>Staat er in een vakje een kleur die niet bij de rij hoort, haak dan door met de draad die je in je hand hebt. In de volgende rij komt er een stokje overheen.</li>
          </>
        )}
        <li>
          Haak rij 1 en 2, onder de extra dikke lijn, één keer. Haak daarna rij {herhaalVan} tot en met {herhaalTot} zo vaak als je motieven
          boven elkaar wilt. In elke rij haak je steek 1 tot en met {steken} steeds opnieuw.
        </li>
        <li>
          Eindig met nog één keer rij {herhaalVan}. {inset ? 'Haak daarin een vaste waar een rondje staat. ' : ''}Zo wordt de bovenste rij af.
        </li>
      </ol>
      <p>
        {inset && `De langste ketting is ${langsteKetting(patroon)} lossen. `}
        Er staat nooit een kruisje recht boven een kruisje. Kom je dat toch tegen, dan zit je een rij of steek verkeerd. Haak eerst
        een proeflapje.
      </p>
    </>
  );
}
