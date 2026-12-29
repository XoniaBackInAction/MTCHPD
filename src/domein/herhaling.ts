import { verklein, type Beeld } from './beeld';

/** Het rapport: het kleinste stuk dat zich herhaalt, in beeldpunten van het plaatje. */
export type Herhaling = Readonly<{
  breed: number;
  /** Hoogte van één laag. */
  hoog: number;
  /** Elke laag ligt een half motief opzij. */
  verspringt: boolean;
  /** Hoe sterk het plaatje op zichzelf lijkt als je het verschuift, van 0 tot 1. */
  gelijkenis: number;
}>;

// Losse figuren en foto's blijven hier in de proeven onder, naadloze patronen erboven.
const DREMPEL = 0.8;
const WERKMAAT = 260;
// Zo ver schuiven we hooguit. Er blijft dan een vijfde van het plaatje over om te vergelijken: het motief hoeft er dus maar 1,25 keer op te staan.
const VERST = 0.8;
// Schuiven we ver, dan is het deel dat overlapt klein en lijkt het sneller toevallig. Daarom moet het dan beter kloppen.
const VER = 0.62;
const DREMPEL_VER = 0.9;

/** Zoekt het rapport door het plaatje met een verschoven kopie van zichzelf te vergelijken. Geen herhaling: null. */
export function vindHerhaling(plaatje: Beeld): Herhaling | null {
  const b = verklein(plaatje, WERKMAAT);
  const schaalX = plaatje.breedte / b.breedte;
  const schaalY = plaatje.hoogte / b.hoogte;
  const min = Math.max(8, Math.floor(Math.min(b.breedte, b.hoogte) / 25));
  const maxX = Math.floor(b.breedte * VERST);
  const maxY = Math.floor(b.hoogte * VERST);

  const opzij = periode(reeks(maxX, (dx) => gelijkenis(b, 0, dx)), min);
  if (!opzij) return null;
  const omhoog = periode(reeks(maxY, (dy) => gelijkenis(b, dy, 0)), min);

  // Verspringend: een laag hoger past het plaatje een half motief opzij.
  const half = Math.round(opzij.maat / 2);
  const schuin = periode(
    reeks(maxY, (dy) => Math.max(gelijkenis(b, dy, -half - 1), gelijkenis(b, dy, -half), gelijkenis(b, dy, -half + 1))),
    min,
  );
  if (schuin && (!omhoog || schuin.maat < 0.75 * omhoog.maat)) {
    const laag = omhoog ? omhoog.maat / Math.round(omhoog.maat / schuin.maat) : schuin.maat;
    return {
      breed: opzij.maat * schaalX,
      hoog: laag * schaalY,
      verspringt: true,
      gelijkenis: Math.min(opzij.gelijkenis, schuin.gelijkenis),
    };
  }
  if (!omhoog) return null;
  return {
    breed: opzij.maat * schaalX,
    hoog: omhoog.maat * schaalY,
    verspringt: false,
    gelijkenis: Math.min(opzij.gelijkenis, omhoog.gelijkenis),
  };
}

const reeks = (max: number, f: (i: number) => number) => Float64Array.from({ length: max + 1 }, (_, i) => f(i));

/** Correlatie tussen het plaatje en zichzelf, dy omlaag en dx opzij geschoven. Telt alleen het deel dat overlapt. */
function gelijkenis({ breedte, hoogte, rgb }: Beeld, dy: number, dx: number): number {
  const x0 = Math.max(0, -dx);
  const x1 = Math.min(breedte, breedte - dx);
  const n = (x1 - x0) * (hoogte - dy);
  let samen = 0;
  let eigen1 = 0;
  let eigen2 = 0;
  for (let k = 0; k < 3; k++) {
    let s1 = 0, s2 = 0, q1 = 0, q2 = 0, p = 0;
    for (let y = 0; y < hoogte - dy; y++) {
      let i = (y * breedte + x0) * 3 + k;
      let j = ((y + dy) * breedte + x0 + dx) * 3 + k;
      for (let x = x0; x < x1; x++, i += 3, j += 3) {
        const a = rgb[i]!;
        const c = rgb[j]!;
        s1 += a; s2 += c; q1 += a * a; q2 += c * c; p += a * c;
      }
    }
    samen += p - (s1 * s2) / n;
    eigen1 += q1 - (s1 * s1) / n;
    eigen2 += q2 - (s2 * s2) / n;
  }
  return samen / Math.sqrt(Math.max(eigen1 * eigen2, 1e-9));
}

/** De kleinste verschuiving met (bijna) de hoogste gelijkenis, nauwkeuriger gemaakt met het verste veelvoud. */
function periode(v: Float64Array, min: number): { maat: number; gelijkenis: number } | null {
  const ver = (v.length / VERST) * VER;
  const toppen: { plek: number; hoogte: number }[] = [];
  for (let i = min; i < v.length - 1; i++) {
    const [voor, hier, na] = [v[i - 1]!, v[i]!, v[i + 1]!];
    if (hier < (i > ver ? DREMPEL_VER : DREMPEL) || hier < voor || hier <= na) continue;
    const bol = voor - 2 * hier + na;
    toppen.push({ plek: i + (bol ? (0.5 * (voor - na)) / bol : 0), hoogte: hier });
  }
  if (!toppen.length) return null;
  // De verre toppen tellen alleen mee als er dichtbij geen zijn.
  const dichtbij = toppen.filter((t) => t.plek <= ver);
  if (dichtbij.length) toppen.splice(0, toppen.length, ...dichtbij);
  const hoogste = Math.max(...toppen.map((t) => t.hoogte));
  const goed = toppen.filter((t) => t.hoogte >= hoogste - 0.06);
  let maat = goed[0]!.plek;
  for (const { plek } of goed.slice(1)) {
    const keer = Math.round(plek / maat);
    if (Math.abs(plek / keer - maat) < Math.max(1.5, 0.02 * maat)) maat = plek / keer;
  }
  return { maat, gelijkenis: goed[0]!.hoogte };
}
