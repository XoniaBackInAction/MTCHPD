/** Een plaatje als getallen: per beeldpunt rood, groen en blauw (0 tot en met 255). */
export type Beeld = Readonly<{ breedte: number; hoogte: number; rgb: Float32Array }>;

/** Van de vier getallen per punt (met doorzichtigheid) die een browser geeft naar drie; doorzichtig wordt wit. */
export function beeldVanRgba(breedte: number, hoogte: number, rgba: ArrayLike<number>): Beeld {
  const rgb = new Float32Array(breedte * hoogte * 3);
  for (let i = 0; i < breedte * hoogte; i++) {
    const dekking = rgba[i * 4 + 3]! / 255;
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = rgba[i * 4 + k]! * dekking + 255 * (1 - dekking);
  }
  return { breedte, hoogte, rgb };
}

/** Maakt een plaatje kleiner door te middelen, zodat de langste kant hooguit `max` is. */
export function verklein(beeld: Beeld, max: number): Beeld {
  const f = Math.max(beeld.breedte, beeld.hoogte) / max;
  if (f <= 1) return beeld;
  const breedte = Math.max(1, Math.round(beeld.breedte / f));
  const hoogte = Math.max(1, Math.round(beeld.hoogte / f));
  const tussen = middelRegels(beeld.rgb, beeld.hoogte, beeld.breedte, breedte, 3, beeld.breedte * 3);
  const rgb = middelKolommen(tussen, breedte, beeld.hoogte, hoogte);
  return { breedte, hoogte, rgb };
}

// Gewogen gemiddelde langs een regel: elk nieuw punt is het gemiddelde van het stuk dat het bedekt.
function gewichten(van: number, naar: number): [number, number][][] {
  const f = van / naar;
  return Array.from({ length: naar }, (_, i) => {
    const uit: [number, number][] = [];
    for (let p = Math.floor(i * f); p < Math.min(van, Math.ceil((i + 1) * f)); p++) {
      const deel = Math.min(p + 1, (i + 1) * f) - Math.max(p, i * f);
      if (deel > 1e-9) uit.push([p, deel / f]);
    }
    return uit;
  });
}

function middelRegels(bron: Float32Array, regels: number, van: number, naar: number, k: number, stap: number): Float32Array {
  const uit = new Float32Array(regels * naar * k);
  const g = gewichten(van, naar);
  for (let y = 0; y < regels; y++)
    for (let x = 0; x < naar; x++)
      for (const [p, w] of g[x]!) for (let c = 0; c < k; c++) uit[(y * naar + x) * k + c]! += bron[y * stap + p * k + c]! * w;
  return uit;
}

function middelKolommen(bron: Float32Array, breedte: number, van: number, naar: number): Float32Array {
  const uit = new Float32Array(breedte * naar * 3);
  const g = gewichten(van, naar);
  const r = breedte * 3;
  for (let y = 0; y < naar; y++) for (const [p, w] of g[y]!) for (let i = 0; i < r; i++) uit[y * r + i]! += bron[p * r + i]! * w;
  return uit;
}

/** Maakt een heel klein plaatje groter door elk punt te herhalen, zodat de randen scherp blijven. */
export function vergrootKlein(beeld: Beeld, min: number): Beeld {
  const f = Math.ceil(min / Math.max(beeld.breedte, beeld.hoogte));
  if (f <= 1) return beeld;
  const breedte = beeld.breedte * f;
  const hoogte = beeld.hoogte * f;
  const rgb = new Float32Array(breedte * hoogte * 3);
  for (let y = 0; y < hoogte; y++)
    for (let x = 0; x < breedte; x++) {
      const i = (Math.floor(y / f) * beeld.breedte + Math.floor(x / f)) * 3;
      for (let k = 0; k < 3; k++) rgb[(y * breedte + x) * 3 + k] = beeld.rgb[i + k]!;
    }
  return { breedte, hoogte, rgb };
}
