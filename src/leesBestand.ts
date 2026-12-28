import { beeldVanRgba, type Beeld } from './domein/beeld';

const MAX_KANT = 1200;

/** Leest een plaatje in de browser. Geeft null als het bestand kapot of maar half is. */
export async function leesBestand(bestand: Blob): Promise<Beeld | null> {
  try {
    // createImageBitmap weigert ook een half bestand. Een gewoon <img> toont dat zonder fout.
    const plaatje = await createImageBitmap(bestand);
    const f = Math.min(1, MAX_KANT / Math.max(plaatje.width, plaatje.height));
    const doek = document.createElement('canvas');
    doek.width = Math.max(1, Math.round(plaatje.width * f));
    doek.height = Math.max(1, Math.round(plaatje.height * f));
    const pen = doek.getContext('2d', { willReadFrequently: true })!;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(plaatje, 0, 0, doek.width, doek.height);
    plaatje.close();
    return beeldVanRgba(doek.width, doek.height, pen.getImageData(0, 0, doek.width, doek.height).data);
  } catch {
    return null;
  }
}
