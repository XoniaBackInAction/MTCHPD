import { taken, type Antwoord, type Taken, type Vraag } from './taken';

type Wachtende = { klaar: (uitkomst: never) => void; mis: (fout: Error) => void };

let rekenaar: Worker | null = null;
let teller = 0;
const wachtenden = new Map<number, Wachtende>();

function start(): Worker {
  const w = new Worker(new URL('./reken.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }: MessageEvent<Antwoord>) => {
    const wachtende = wachtenden.get(data.nummer);
    wachtenden.delete(data.nummer);
    if (data.fout) wachtende?.mis(new Error(data.fout));
    else wachtende?.klaar(data.uitkomst as never);
  };
  w.onerror = () => {
    for (const { mis } of wachtenden.values()) mis(new Error('Het rekenen is gestopt'));
    wachtenden.clear();
    w.terminate();
    rekenaar = null;
  };
  return w;
}

/** Laat een taak uitrekenen naast de pagina. Kan de browser dat niet, dan gewoon hier. */
export function reken<T extends keyof Taken>(taak: T, ...gegevens: Parameters<Taken[T]>): Promise<ReturnType<Taken[T]>> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve().then(() => (taken[taak] as (...g: unknown[]) => ReturnType<Taken[T]>)(...gegevens));
  }
  rekenaar ??= start();
  const nummer = ++teller;
  return new Promise((klaar, mis) => {
    wachtenden.set(nummer, { klaar, mis });
    rekenaar!.postMessage({ nummer, taak, gegevens } satisfies Vraag);
  });
}
