/**
 * Le frecce della pagella: figura animata, 5 passi. Sezione «Le frecce della
 * pagella» di volumes/archivista/le-forme-normali.mdx, dopo lo schema.
 *
 * Le otto colonne della pagella sono una pila di righe, con la chiave
 * (studente, materia) in un riquadro in alto. Le dipendenze sono frecce a mano
 * che girano ai lati della pila: a sinistra quelle dallo studente, a destra
 * quella dalla chiave intera, quella dalla materia (l'arco più largo) e quelle
 * dalla casa. Al passo 5 compaiono le quattro relazioni del seed
 * `archivista/pagella-terza`, una per gruppo di frecce, con la chiave
 * sottolineata: a destra della pila nella `larga`, sotto nella `stretta`.
 *
 * Le colonne sono in un ordine diverso da quello dello schema nella lezione:
 * la chiave in alto, poi le colonne nell'ordine in cui le raggiungono le
 * frecce, così le frecce non si incrociano.
 */
import { larghezzaTesto } from '@site/src/components/Figura/misure';
import type {
  FiguraDef,
  Oggetto,
  Scena,
} from '@site/src/components/Figura/tipi';

/** Larghezza di una cella della pila e passo verticale fra le celle. */
const W = 140;
const RIGA = 28;
const PASSO = 36;

/** Colonne della pila, dall'alto: le prime due sono la chiave. */
const COLONNE = [
  'studente',
  'materia',
  'voto',
  'anno',
  'casa',
  'colori_casa',
  'animale_casa',
  'professore',
] as const;
type Colonna = (typeof COLONNE)[number];

/** Le quattro relazioni del passo 5: celle e quante sono di chiave. */
const RELAZIONI = [
  { nome: 'voto', celle: ['studente', 'materia', 'voto'], chiave: 2 },
  { nome: 'studente', celle: ['nome', 'anno', 'casa'], chiave: 1 },
  { nome: 'materia', celle: ['nome', 'professore'], chiave: 1 },
  { nome: 'casa', celle: ['nome', 'colori', 'animale'], chiave: 1 },
] as const;

const CORPO_CELLA = 15;
const larghezzaCella = (t: string) =>
  Math.ceil(larghezzaTesto(t, CORPO_CELLA, 'netto', 'codice')) + 20;

interface Disposizione {
  larghezza: number;
  altezza: number;
  /** Angolo in alto a sinistra della relazione i del passo 5. */
  relazione: (i: number) => [number, number];
}

/** Bordo sinistro della pila e alto del riquadro della chiave. */
const X0 = 80;
const Y0 = 34;
/** Alto della cella i della pila. */
const yCella = (i: number) =>
  i < 2 ? Y0 + 34 + PASSO * i : Y0 + 146 + PASSO * (i - 2);
const meta = (i: number) => yCella(i) + RIGA / 2;
const indice = (c: Colonna) => COLONNE.indexOf(c);

const LARGA: Disposizione = {
  larghezza: 620,
  altezza: 400,
  relazione: (i) => [360, Y0 + 82 * i],
};

const STRETTA: Disposizione = {
  larghezza: 340,
  altezza: 712,
  relazione: (i) => [20, 416 + 76 * i],
};

const visibile = { opacita: 1, progresso: 1 };

function crea(d: Disposizione): Scena {
  const cella = (c: Colonna): Oggetto => ({
    id: `col-${c}`,
    tipo: 'riga',
    natura: 'dato',
    ruolo: 'dato',
    x: X0,
    y: yCella(indice(c)),
    l: W,
    testo: c,
    iniziale: visibile,
  });

  /** Freccia da un lato della pila: `lato` −1 sinistra, +1 destra. */
  const freccia = (
    id: string,
    da: [number, number],
    a: Colonna,
    lato: -1 | 1,
    curva: number,
  ): Oggetto => {
    const xa = lato < 0 ? X0 - 2 : X0 + W + 2;
    return {
      id,
      tipo: 'freccia',
      natura: 'concetto',
      ruolo: 'inchiostro',
      x: da[0],
      y: da[1],
      dx: xa - da[0],
      dy: meta(indice(a)) - da[1],
      // La freccia scende: curva positiva va a sinistra, negativa a destra.
      curva: -lato * curva,
    };
  };

  const sinistra = (c: Colonna): [number, number] => [X0 - 2, meta(indice(c))];
  const destra = (c: Colonna): [number, number] => [
    X0 + W + 2,
    meta(indice(c)),
  ];

  const relazioni = RELAZIONI.flatMap((r, i): Oggetto[] => {
    const [x, y] = d.relazione(i);
    const larghezze = r.celle.map(larghezzaCella);
    const xs = larghezze.reduce<number[]>(
      (acc, l, j) => [...acc, acc[j] + l],
      [0],
    );
    const chiave = Array.from(
      { length: r.chiave },
      (_, j): Oggetto => ({
        id: `rel-${r.nome}-chiave${j}`,
        tipo: 'freccia',
        natura: 'dato',
        ruolo: 'inchiostro',
        x: x + xs[j] + 10,
        y: y + 48,
        dx: Math.ceil(
          larghezzaTesto(r.celle[j], CORPO_CELLA, 'netto', 'codice'),
        ),
        dy: 0,
        punte: 'nessuna',
      }),
    );
    return [
      {
        id: `rel-${r.nome}-nome`,
        tipo: 'testo',
        natura: 'dato',
        ruolo: 'dato',
        x,
        y: y + 14,
        testo: r.nome,
        famiglia: 'codice',
        corpo: 'normale',
      },
      {
        id: `rel-${r.nome}`,
        tipo: 'riga',
        natura: 'dato',
        ruolo: 'dato',
        x,
        y: y + 24,
        l: xs[xs.length - 1],
        celle: [...r.celle],
        larghezze,
      },
      ...chiave,
    ];
  });

  const idRelazioni = RELAZIONI.flatMap((r) => [
    `rel-${r.nome}-nome`,
    `rel-${r.nome}`,
    ...Array.from({ length: r.chiave }, (_, j) => `rel-${r.nome}-chiave${j}`),
  ]);

  return {
    id: 'frecce-della-pagella',
    titolo: 'Le frecce della pagella',
    descrizione:
      'Le otto colonne della pagella, con la chiave studente e materia in un ' +
      'riquadro. Una freccia va dalla chiave intera al voto; dallo studente ' +
      'partono le frecce verso anno e casa, dalla materia quella verso il ' +
      'professore; dalla casa, che non fa parte della chiave, quelle verso ' +
      'colori e animale. Ogni gruppo di frecce diventa una relazione con il ' +
      'determinante come chiave: voto(studente, materia, voto), ' +
      'studente(nome, anno, casa), materia(nome, professore), ' +
      'casa(nome, colori, animale).',
    larghezza: d.larghezza,
    altezza: d.altezza,
    oggetti: [
      {
        id: 'nome-pagella',
        tipo: 'testo',
        natura: 'dato',
        ruolo: 'dato',
        x: X0 - 10,
        y: 20,
        testo: 'pagella',
        famiglia: 'codice',
        corpo: 'normale',
        iniziale: visibile,
      },
      {
        id: 'chiave',
        tipo: 'riquadro',
        natura: 'concetto',
        ruolo: 'inchiostro',
        x: X0 - 10,
        y: Y0,
        l: W + 20,
        a: 34 + PASSO + RIGA + 8,
        etichetta: 'chiave',
        iniziale: visibile,
      },
      ...COLONNE.map(cella),
      {
        // Dal bordo inferiore del riquadro: parte da tutta la chiave.
        id: 'f-voto',
        tipo: 'freccia',
        natura: 'concetto',
        ruolo: 'inchiostro',
        x: X0 + W / 2,
        y: Y0 + 34 + PASSO + RIGA + 10,
        dx: 0,
        dy: yCella(2) - (Y0 + 34 + PASSO + RIGA + 10) - 2,
      },
      freccia('f-anno', sinistra('studente'), 'anno', -1, 78),
      freccia('f-casa', sinistra('studente'), 'casa', -1, 112),
      freccia('f-professore', destra('materia'), 'professore', 1, 150),
      freccia('f-colori', destra('casa'), 'colori_casa', 1, 34),
      freccia('f-animale', destra('casa'), 'animale_casa', 1, 56),
      ...relazioni,
    ],
    passi: [
      {
        didascalia:
          'La pagella ha otto colonne; la chiave, nel riquadro, è la coppia di studente e materia.',
        animazioni: [],
      },
      {
        didascalia:
          'Il voto dipende da tutta la chiave: la sua freccia parte dal riquadro intero.',
        animazioni: [
          { fai: 'Create', id: 'f-voto' },
          { fai: 'Indicate', id: 'f-voto' },
        ],
      },
      {
        didascalia:
          'Anno e casa dipendono dal solo studente, il professore dalla sola materia: una parte della chiave.',
        animazioni: [
          { fai: 'Create', id: 'f-anno' },
          { fai: 'Create', id: 'f-casa', ritardo: 200 },
          { fai: 'Create', id: 'f-professore', ritardo: 400 },
          { fai: 'Indicate', id: 'f-anno' },
          { fai: 'Indicate', id: 'f-casa' },
          { fai: 'Indicate', id: 'f-professore' },
        ],
      },
      {
        didascalia:
          'Colori e animale dipendono dalla casa, una colonna che non fa parte della chiave.',
        animazioni: [
          { fai: 'Create', id: 'f-colori' },
          { fai: 'Create', id: 'f-animale', ritardo: 200 },
          { fai: 'Indicate', id: 'f-colori' },
          { fai: 'Indicate', id: 'f-animale' },
        ],
      },
      {
        didascalia:
          'Ogni determinante diventa chiave di una relazione con le colonne che determina; lì studente e materia si chiamano nome.',
        animazioni: idRelazioni.flatMap((id, j) => [
          {
            fai: id.endsWith('-nome')
              ? ('Write' as const)
              : ('Create' as const),
            id,
            ritardo: 120 * j,
          },
          ...(id.includes('-chiave') || id.endsWith('-nome')
            ? []
            : [{ fai: 'Indicate' as const, id, ritardo: 120 * j }]),
        ]),
      },
    ],
  };
}

const figura: FiguraDef = { scena: crea(LARGA), stretta: crea(STRETTA) };
export default figura;
