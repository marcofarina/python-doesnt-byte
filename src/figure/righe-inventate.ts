/**
 * Righe inventate: figura statica, un passo. Sezione «Righe inventate» di
 * volumes/archivista/normalizzare-uno-schema.mdx, dopo lo spoiler della
 * ricomposizione sulla quantità.
 *
 * I dati sono quelli del dataset `archivista/ricettario`: le righe di
 * `quantita_per_pozione` e di `quantita_per_ingrediente` con le quantità 1,
 * 2 e 3. Ogni riga di sinistra si aggancia alle due righe di destra con la
 * stessa quantità: un aggancio è giusto (è una riga di `dose`), l'altro è
 * inventato. Le quantità 4, 5, 6 e 7 compaiono una volta per parte: quattro
 * agganci giusti, che la figura non disegna. In tutto 6 + 6 + 4 = 16 righe.
 *
 * Le linee partono dalla cella della quantità, la colonna su cui si
 * ricompone. `larga`: le due relazioni affiancate, linee dritte (gli agganci
 * giusti orizzontali, gli inventati incrociati). `stretta`: le relazioni una
 * sopra l'altra, con la quantità a destra in tutte e due e le linee curve nel
 * margine destro; la relazione di sotto ha le righe in ordine inverso, così
 * gli agganci di una quantità stanno dentro quelli della quantità prima.
 */
import type {
  FiguraDef,
  Oggetto,
  Scena,
} from '@site/src/components/Figura/tipi';

const INTESTAZIONE = 32;
const RIGA = 28;
const QUANTITA = 90;
const NOME = 206;

const POZIONI: [string, string][] = [
  ['Pozione Polisucco', '1'],
  ['Pozione Restringente', '1'],
  ['Pozione Polisucco', '2'],
  ['Pozione Restringente', '2'],
  ['Pozione Polisucco', '3'],
  ['Pozione Restringente', '3'],
];

const INGREDIENTI: [string, string][] = [
  ['corno di bicorno', '1'],
  ['fico avvizzito', '1'],
  ['sanguisughe', '2'],
  ['radici di margherita', '2'],
  ['poligono', '3'],
  ['sanguisughe', '3'],
];

/**
 * Gli agganci: riga di sinistra, riga di destra (indici in POZIONI e
 * INGREDIENTI), giusto o inventato. Le coppie giuste sono righe di `dose`.
 */
const AGGANCI: [number, number, boolean][] = [
  [0, 0, true], // Polisucco, corno di bicorno, 1
  [1, 1, true], // Restringente, fico avvizzito, 1
  [0, 1, false], // Polisucco, fico avvizzito, 1
  [1, 0, false], // Restringente, corno di bicorno, 1
  [2, 2, true], // Polisucco, sanguisughe, 2
  [3, 3, true], // Restringente, radici di margherita, 2
  [2, 3, false], // Polisucco, radici di margherita, 2
  [3, 2, false], // Restringente, sanguisughe, 2
  [4, 4, true], // Polisucco, poligono, 3
  [5, 5, true], // Restringente, sanguisughe, 3
  [4, 5, false], // Polisucco, sanguisughe, 3
  [5, 4, false], // Restringente, poligono, 3
];

interface Posto {
  x: number;
  y: number;
}

interface Disposizione {
  larghezza: number;
  altezza: number;
  testa: Posto;
  sinistra: Posto;
  destra: Posto;
  /** Colonne della relazione degli ingredienti: quantità prima o dopo. */
  quantitaPrima: boolean;
  /** Righe della relazione degli ingredienti dall'ultima alla prima. */
  inverti: boolean;
  /** Partenza, arrivo e curva dell'aggancio fra la riga i e la riga j. */
  linea: (i: number, j: number) => [number, number, number, number, number];
  nota: Posto;
  larghezzaNota: number;
}

const mezzaRiga = (p: Posto, i: number) =>
  p.y + INTESTAZIONE + RIGA * i + RIGA / 2;

const LARGA: Disposizione = (() => {
  const sinistra = { x: 0, y: 66 };
  const destra = { x: 448, y: 66 };
  return {
    larghezza: 744,
    altezza: 372,
    testa: { x: 372, y: 18 },
    sinistra,
    destra,
    quantitaPrima: true,
    inverti: false,
    linea: (i, j) => [
      NOME + QUANTITA + 4,
      mezzaRiga(sinistra, i),
      destra.x - 4,
      mezzaRiga(destra, j),
      0,
    ],
    nota: { x: 372, y: 300 },
    larghezzaNota: 600,
  };
})();

const STRETTA: Disposizione = (() => {
  const sinistra = { x: 0, y: 66 };
  const destra = { x: 0, y: 318 };
  const bordo = NOME + QUANTITA + 4;
  return {
    larghezza: 380,
    altezza: 650,
    testa: { x: 190, y: 18 },
    sinistra,
    destra,
    quantitaPrima: false,
    inverti: true,
    linea: (i, j) => {
      const y0 = mezzaRiga(sinistra, i);
      const y1 = mezzaRiga(destra, 5 - j);
      // Un livello per quantità: la quantità 1 più fuori, la 3 più dentro.
      const livello = 2 - Math.floor(i / 2);
      const scarto = i === j ? 0 : 8;
      return [bordo, y0, bordo, y1, -(40 + 46 * livello + scarto)];
    },
    nota: { x: 190, y: 560 },
    larghezzaNota: 360,
  };
})();

const visibile = { opacita: 1, progresso: 1 };

function crea(d: Disposizione): Scena {
  const nome = (id: string, p: Posto, testo: string): Oggetto => ({
    id,
    tipo: 'testo',
    natura: 'dato',
    ruolo: 'dato',
    x: p.x,
    y: p.y - 10,
    testo,
    famiglia: 'codice',
    corpo: 'normale',
    iniziale: visibile,
  });

  const ingredienti = d.inverti ? [...INGREDIENTI].reverse() : INGREDIENTI;

  const linee: Oggetto[] = AGGANCI.map(([i, j, giusto]) => {
    const [x, y, x2, y2, curva] = d.linea(i, j);
    return {
      id: `aggancio-${i}-${j}`,
      tipo: 'freccia',
      natura: 'concetto',
      ruolo: giusto ? 'inchiostro' : 'errore',
      x,
      y,
      dx: x2 - x,
      dy: y2 - y,
      curva,
      punte: 'nessuna',
      iniziale: visibile,
    };
  });

  return {
    id: 'righe-inventate',
    titolo: 'Ricomporre sulla quantità inventa righe',
    descrizione:
      'A sinistra le righe di quantita_per_pozione con le quantità 1, 2 e 3: ' +
      'Polisucco e Restringente, una riga per quantità. A destra le righe di ' +
      'quantita_per_ingrediente con le stesse quantità: corno di bicorno e ' +
      'fico avvizzito con 1, sanguisughe e radici di margherita con 2, ' +
      'poligono e sanguisughe con 3. Ogni riga di sinistra è collegata alle ' +
      'due righe di destra con la stessa quantità. Uno dei due collegamenti è ' +
      'una dose vera, l’altro è inventato, come la Polisucco con il fico ' +
      'avvizzito: sei collegamenti inventati in tutto. Le quantità 4, 5, 6 e 7 ' +
      'compaiono una volta per parte e danno un collegamento solo, giusto: ' +
      'la ricomposizione ha 16 righe invece di 10.',
    larghezza: d.larghezza,
    altezza: d.altezza,
    oggetti: [
      {
        id: 'testa',
        tipo: 'testo',
        natura: 'concetto',
        ruolo: 'tenue',
        x: d.testa.x,
        y: d.testa.y,
        testo: 'Le righe con le quantità 1, 2 e 3',
        corpo: 'normale',
        ancora: 'middle',
        iniziale: visibile,
      },
      nome('nome-pozione', d.sinistra, 'quantita_per_pozione'),
      {
        id: 'pozione',
        tipo: 'tabella',
        natura: 'dato',
        ruolo: 'dato',
        x: d.sinistra.x,
        y: d.sinistra.y,
        colonne: ['pozione', 'quantita'],
        larghezze: [NOME, QUANTITA],
        righe: POZIONI.map(([p, q]) => [p, q]),
        iniziale: visibile,
      },
      nome('nome-ingrediente', d.destra, 'quantita_per_ingrediente'),
      {
        id: 'ingrediente',
        tipo: 'tabella',
        natura: 'dato',
        ruolo: 'dato',
        x: d.destra.x,
        y: d.destra.y,
        colonne: d.quantitaPrima
          ? ['quantita', 'ingrediente']
          : ['ingrediente', 'quantita'],
        larghezze: d.quantitaPrima ? [QUANTITA, NOME] : [NOME, QUANTITA],
        righe: ingredienti.map(([n, q]) => (d.quantitaPrima ? [q, n] : [n, q])),
        iniziale: visibile,
      },
      ...linee,
      {
        id: 'altre',
        tipo: 'testo',
        natura: 'concetto',
        ruolo: 'tenue',
        x: d.nota.x,
        y: d.nota.y,
        testo:
          'Le quantità 1, 2 e 3 danno 6 agganci giusti e 6 inventati; le quantità 4, 5, 6 e 7, che compaiono una volta per parte, 4 agganci giusti.',
        larghezzaMax: d.larghezzaNota,
        corpo: 'piccolo',
        ancora: 'middle',
        iniziale: visibile,
      },
      {
        id: 'totale',
        tipo: 'testo',
        natura: 'dato',
        ruolo: 'errore',
        x: d.nota.x,
        y: d.nota.y + (d.inverti ? 74 : 52),
        testo: '6 + 6 + 4 = 16 righe',
        famiglia: 'codice',
        corpo: 'normale',
        ancora: 'middle',
        iniziale: visibile,
      },
    ],
    passi: [
      {
        didascalia:
          'Ricomponendo sulla quantità, ogni riga si aggancia a tutte quelle con lo stesso numero: sei agganci sono inventati.',
        animazioni: [],
      },
    ],
  };
}

const figura: FiguraDef = { scena: crea(LARGA), stretta: crea(STRETTA) };
export default figura;
