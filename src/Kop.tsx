type Pagina = Readonly<{ naam: string; adres: string | null }>;

// Een pagina zonder adres bestaat nog niet en is dus geen link.
const PAGINAS: readonly Pagina[] = [
  { naam: 'Maak je patroon', adres: '/' },
  { naam: 'Welk plaatje is geschikt?', adres: '/geschikt' },
  { naam: 'Technieken', adres: null },
  { naam: 'Voorbeelden', adres: null },
];

/** De bovenkant van elke pagina: de naam en het menu. */
export default function Kop({ hier }: Readonly<{ hier: '/' | '/geschikt' }>) {
  return (
    <header className="balk">
      <a className="naam" href="/">HaakProject</a>
      <span className="status">In de maak</span>
      <nav aria-label="Menu">
        <ul>
          {PAGINAS.map(({ naam, adres }) => (
            <li key={naam}>
              {adres ? <a href={adres} aria-current={adres === hier ? 'page' : undefined}>{naam}</a> : <span>{naam} <small>komt later</small></span>}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
