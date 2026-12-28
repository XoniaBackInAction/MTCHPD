import { taken, type Antwoord, type Vraag } from './taken';

// Draait naast de pagina, zodat die niet vastloopt tijdens het rekenen.
self.onmessage = ({ data }: MessageEvent<Vraag>) => {
  const antwoord: Antwoord = { nummer: data.nummer };
  try {
    antwoord.uitkomst = (taken[data.taak] as (...gegevens: unknown[]) => unknown)(...data.gegevens);
  } catch (fout) {
    antwoord.fout = String(fout);
  }
  self.postMessage(antwoord);
};
