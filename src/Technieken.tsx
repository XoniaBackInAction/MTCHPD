import { useEffect, useMemo, useState } from 'react';
import type { Paletkleur } from './domein/kleuren';
import type { Variant } from './domein/lezen';
import { VERHOUDING, achterkant, alsMotief, maakInset, maakNegatief, maakOverlay, type Mozaiek, type Mozaiekuitkomst } from './domein/mozaiek';
import { TECHNIEKEN, adviseer, type Techniek } from './domein/technieken';
import { maakTapestry, type Telpatroon as Patroon } from './domein/telpatroon';
import { heelMotief, type Vakjes } from './domein/vakjes';
import Garen from './Garen';
import { reken } from './rekenen';
import Stap from './Stap';
import Telpatroon from './Telpatroon';
import Uitvoering from './Uitvoering';
import Voorbeeld from './Voorbeeld';

type Props = Readonly<{ variant: Variant; verspringt: boolean; kleuren: readonly Paletkleur[] }>;
type Voorbeeldbeeld = Readonly<{ kant: string; vakjes: Vakjes; laaghoogte: number }>;
type Stand = Mozaiekuitkomst | 'bezig' | 'mislukt';

/** Waarom een techniek niet kan, of null als hij wel kan of nog wordt uitgerekend. */
function waaromNiet(stand: Stand, steken: number): string | null {
  if (stand === 'bezig') return null;
  if (stand === 'mislukt') return 'Het rekenen is niet gelukt.';
  switch (stand.reden) {
    case null: return null;
    case 'kleuren': return 'Kan niet: je motief heeft te veel kleuren.';
    case 'lossen': return 'Kan niet: er zou een rij zijn met alleen lossen.';
    case 'verschil': return `Lukt niet op ${steken} steken: je motief is dan niet te herkennen.${steken < 44 ? ' Kies hierboven 44 steken, misschien lukt het dan wel.' : ''}`;
  }
}

/** De techniek kiezen en het telpatroon bekijken. Elke techniek heeft een eigen telpatroon. */
export default function Technieken({ variant, verspringt, kleuren }: Props) {
  const [keuze, setKeuze] = useState<Techniek | null>(null);
  const [zietAchterkant, setZietAchterkant] = useState(false);
  const [overlay, setOverlay] = useState<Stand>('bezig');
  const [inset, setInset] = useState<Stand>('bezig');

  useEffect(() => {
    let telt = true;
    for (const [techniek, zet] of [['overlay', setOverlay], ['inset', setInset]] as const) {
      zet('bezig');
      reken('maakMozaiek', variant, techniek).then((u) => telt && zet(u), () => telt && zet('mislukt'));
    }
    return () => void (telt = false);
  }, [variant]);

  const standVan = (t: Techniek): Stand | null => (t === 'standaard' ? null : t === 'inset' ? inset : overlay);
  const klaar = overlay !== 'bezig';
  const advies = adviseer(klaar && overlay !== 'mislukt' && overlay.reden === null && !overlay.grof, zietAchterkant, new Set(variant.vakjes.flat()).size);
  const gekozen = keuze ?? advies;
  const stand = standVan(gekozen);
  const mozaiek = stand && typeof stand === 'object' ? stand.mozaiek : null;

  const patroon = useMemo((): Patroon | null => {
    if (gekozen === 'standaard') return maakTapestry(heelMotief(variant.vakjes, verspringt));
    if (!mozaiek) return null;
    return { overlay: maakOverlay, 'overlay-negatief': maakNegatief, inset: maakInset }[gekozen](mozaiek);
  }, [gekozen, mozaiek, variant, verspringt]);

  // Bij een oneven aantal rijen staat het motief twee keer in het telpatroon, bij verspringen ook.
  const hoogteVan = ({ vakjes }: Mozaiek) => vakjes.length / (verspringt || (variant.rijen % 2 && vakjes.length === 2 * variant.rijen) ? 2 : 1);
  const rijenPerMotief = mozaiek ? hoogteVan(mozaiek) : variant.rijen;
  const rijhoogte = gekozen === 'inset' ? VERHOUDING.inset : VERHOUDING.overlay;

  /** Het motief zoals het er in deze techniek uitziet. Bij de negatieve steek ook de achterkant, want daar kies je hem voor. */
  const tegels = useMemo(() => {
    const maak = (t: Techniek): readonly Voorbeeldbeeld[] => {
      if (t === 'standaard') return [{ kant: '', vakjes: heelMotief(variant.vakjes, verspringt), laaghoogte: variant.rijen }];
      const s = t === 'inset' ? inset : overlay;
      if (typeof s !== 'object' || !s.mozaiek) return [];
      const m = s.mozaiek;
      const laaghoogte = hoogteVan(m);
      const voor = { kant: '', vakjes: alsMotief(m), laaghoogte };
      return t === 'overlay-negatief' ? [{ ...voor, kant: 'Voorkant' }, { kant: 'Achterkant', vakjes: achterkant(maakNegatief(m)), laaghoogte }] : [voor];
    };
    return new Map(TECHNIEKEN.map((t) => [t.id, maak(t.id)]));
  }, [variant, verspringt, overlay, inset]);

  return (
    <>
      <Stap nr={3} kop={<h3>Kies je techniek</h3>}>
        <fieldset className="vraag">
          <legend>Zie je straks ook de achterkant, zoals bij een sjaal of deken?</legend>
          {[false, true].map((ja) => (
            <label key={String(ja)}>
              <input type="radio" name="achterkant" checked={zietAchterkant === ja} onChange={() => setZietAchterkant(ja)} />
              {ja ? 'Ja' : 'Nee'}
            </label>
          ))}
        </fieldset>
        <fieldset className="soorten technieken">
          <legend>Hoe wil je het haken?</legend>
          {TECHNIEKEN.map((t) => {
            const s = standVan(t.id);
            const niet = s && waaromNiet(s, variant.steken);
            return (
              <label className="soort" key={t.id}>
                <input type="radio" name="techniek" checked={gekozen === t.id} disabled={s === 'bezig' || Boolean(niet)} onChange={() => setKeuze(t.id)} />
                <span>
                  <strong>{t.naam}</strong> <span>{t.uitleg}</span> {s === 'bezig' && <em>Even rekenen</em>}
                  {niet && <em className="niet">{niet}</em>}
                  {s && typeof s === 'object' && s.mozaiek && s.grof && (
                    <em className="grof">Je motief wordt hier grover. Kijk in het voorbeeld of je het mooi vindt.{variant.steken < 44 && ' Op 44 steken wordt het fijner.'}</em>
                  )}
                  {klaar && advies === t.id && <em className="best">Past het best</em>}
                </span>
                <span className="tegels">
                  {tegels.get(t.id)!.map(({ kant, vakjes, laaghoogte }) => (
                    <span key={kant}>
                      <Voorbeeld
                        vakjes={vakjes}
                        verspringt={false}
                        kleuren={kleuren}
                        rijhoogte={t.id === 'standaard' ? 1 : t.id === 'inset' ? VERHOUDING.inset : VERHOUDING.overlay}
                        laaghoogte={laaghoogte}
                        keer={3}
                        naam=""
                      />
                      {kant}
                    </span>
                  ))}
                </span>
              </label>
            );
          })}
        </fieldset>
        {!keuze && !klaar && (
          <p role="status">
            We zoeken uit welke techniek het best past. Dat duurt een paar tellen, en met veel kleuren wat langer.
            <span className="bezig" />
          </p>
        )}
      </Stap>
      {patroon && (keuze || klaar) && (
        <>
          <Stap nr={4} kop={<h3>Je telpatroon voor {TECHNIEKEN.find((t) => t.id === gekozen)!.naam.toLowerCase()}</h3>}>
            {mozaiek && (
              <>
                <p>Bij deze techniek vallen de steken anders. Daarom krijgt je motief een eigen telpatroon.</p>
                <figure className="klein-beeld">
                  <Voorbeeld vakjes={alsMotief(mozaiek)} verspringt={false} kleuren={kleuren} rijhoogte={rijhoogte} laaghoogte={rijenPerMotief} naam="De voorkant" />
                  <figcaption>Zo wordt de voorkant ongeveer, 4 bij 4.</figcaption>
                </figure>
                {gekozen === 'overlay-negatief' && (
                  <figure className="klein-beeld">
                    <Voorbeeld vakjes={achterkant(patroon)} verspringt={false} kleuren={kleuren} rijhoogte={rijhoogte} laaghoogte={rijenPerMotief} naam="De achterkant" />
                    <figcaption>{mozaiek.kleuren.length > 2 ? 'En zo de achterkant: motief en achtergrond ruilen daar van plaats.' : 'En zo de achterkant: hetzelfde motief, met de kleuren omgekeerd.'}</figcaption>
                  </figure>
                )}
              </>
            )}
            <p>Begin rechtsonder. Lees elke rij van rechts naar links, en de rijen van onder naar boven.</p>
            <Telpatroon patroon={patroon} kleuren={kleuren} />
            <Uitvoering techniek={gekozen} patroon={patroon} kleuren={kleuren} />
          </Stap>
          <Garen techniek={gekozen} patroon={patroon} rijenPerMotief={rijenPerMotief} kleuren={kleuren} />
        </>
      )}
    </>
  );
}
