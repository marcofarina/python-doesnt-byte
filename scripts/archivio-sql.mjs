/**
 * Genera i seed SQL del Volume 3 dai file JSON dell'archivio, che restano
 * l'unica fonte dei dati:
 *
 *   static/archivio/hogwarts/studenti.json  (nome, casa, anno)
 *   static/archivio/hogwarts/punti.json     (studente, casa, punti, professore)
 *   static/archivio/hogwarts/case.json      (nome, colori, animale)
 *     ->  static/sql-datasets/archivista/registro-punti.sql
 *     ->  static/sql-datasets/archivista/casa-attributo.sql
 *     ->  static/sql-datasets/archivista/casa-entita.sql
 *     ->  static/sql-datasets/archivista/omonimi.sql
 *     ->  static/sql-datasets/archivista/corsi-colonna.sql
 *     ->  static/sql-datasets/archivista/iscrizione.sql
 *     ->  static/sql-datasets/archivista/patronus.sql
 *     ->  static/sql-datasets/archivista/pagella-per-studente.sql
 *     ->  static/sql-datasets/archivista/pagella.sql
 *     ->  static/sql-datasets/archivista/pagella-seconda.sql
 *     ->  static/sql-datasets/archivista/pagella-terza.sql
 *     ->  static/sql-datasets/archivista/insegnamento.sql
 *     ->  static/sql-datasets/archivista/ricettario.sql
 *     ->  static/sql-datasets/archivista/clessidre.sql
 *
 * registro-punti: tre tabelle (studente, professore, assegnazione).
 * L'assegnazione NON porta la casa (sta in studente): è la normalizzazione
 * della lezione sul DBMS.
 * casa-attributo / casa-entita: le due versioni dello schema della lezione
 * «Entità e attributi» (la casa come colonna di studente, la casa come tabella).
 * omonimi: la tabella studente senza chiave, con due James Potter (lezione
 * «Identificare senza ambiguità: le chiavi»).
 * corsi-colonna / iscrizione: i corsi in una colonna di studente, poi
 * l'associazione molti a molti con il voto (lezione «Le associazioni molti a
 * molti»). Corsi e voti non sono nell'archivio JSON: stanno in CORSI e VOTI.
 * patronus: i membri dell'Esercito di Silente nel 1995-96 più Draco Malfoy,
 * con il Patronus (NULL dove non c'è) e la casa senza NOT NULL (lezione «Il
 * valore che non c'è: NULL»). Gli studenti non sono quelli di studenti.json
 * (altri anni, altri personaggi): stanno in PATRONUS, come CORSI e VOTI.
 *
 * Capitolo 4 («Normalizzare»):
 * pagella: una relazione sola con tutto ciò che serve a stampare le pagelle
 * (studente, casa con colori e animale, materia con professore, voto), una
 * riga per voto; ha le tre anomalie e rispetta tutte le regole del capitolo 3.
 * pagella-per-studente: la stessa pagella prima della prima forma normale, una
 * riga per studente con materie, professori e voti in una cella ciascuno.
 * pagella-seconda / pagella-terza: la stessa pagella dopo la seconda e dopo la
 * terza forma normale (studente + materia + voto; poi anche casa).
 * insegnamento: chi ha insegnato Pozioni, Difesa contro le Arti Oscure e
 * Trasfigurazione dal 1991-92 al 1996-97 (INSEGNAMENTO nello script).
 * ricettario: il ricettario della classe di Pozioni, dalla tabella con gli
 * ingredienti in una cella alla decomposizione giusta e a quella sbagliata
 * (POZIONI, INGREDIENTI, ARMADI, DOSI nello script).
 * clessidre: il registro dei punti più il totale di ogni casa tenuto a parte,
 * come le clessidre della scuola.
 * Voti e materie della pagella sono quelli di MATERIE e VOTI.
 *
 * Uso:
 *   node scripts/archivio-sql.mjs           riscrive il seed
 *   node scripts/archivio-sql.mjs --check   esce con codice 1 se un seed su
 *                                           disco differisce da quello generato
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const studentiPath = join(root, 'static/archivio/hogwarts/studenti.json');
const puntiPath = join(root, 'static/archivio/hogwarts/punti.json');
const casePath = join(root, 'static/archivio/hogwarts/case.json');
const outDir = join(root, 'static/sql-datasets/archivista');

const q = (text) => `'${String(text).replaceAll("'", "''")}'`;

const leggi = (path) => JSON.parse(readFileSync(path, 'utf8'));

function registroPunti(studenti, punti) {
  const casaDi = new Map(studenti.map((s) => [s.nome, s.casa]));
  for (const r of punti) {
    if (!casaDi.has(r.studente)) {
      throw new Error(
        `punti.json nomina «${r.studente}», che non è in studenti.json`,
      );
    }
    // La casa nel registro è ridondante: se diverge da studenti.json, il
    // seed (che la tiene solo in studente) smentirebbe la lezione 1.
    if (casaDi.get(r.studente) !== r.casa) {
      throw new Error(
        `${r.studente}: casa «${r.casa}» in punti.json, «${casaDi.get(r.studente)}» in studenti.json`,
      );
    }
  }
  // Professori nell'ordine in cui compaiono nel registro.
  const professori = [...new Set(punti.map((r) => r.professore))];

  const righeStudenti = studenti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno})`)
    .join(',\n');
  const righeProfessori = professori.map((p) => `    (${q(p)})`).join(',\n');
  const righeAssegnazioni = punti
    .map(
      (r, i) =>
        `    (${i + 1}, ${q(r.studente)}, ${r.punti}, ${q(r.professore)})`,
    )
    .join(',\n');

  return `-- Dataset «registro-punti» — Volume 3, Manuale dell'Archivista.
-- Il registro dei punti delle lezioni 1 e 2, in tre tabelle: studenti,
-- professori, assegnazioni. L'assegnazione non porta la casa: sta in studente.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,punti}.json. Non modificarlo a mano:
-- cambia i JSON e lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome  TEXT    PRIMARY KEY,
    casa  TEXT    NOT NULL,
    anno  INTEGER NOT NULL
);

CREATE TABLE professore (
    nome  TEXT    PRIMARY KEY
);

CREATE TABLE assegnazione (
    id          INTEGER PRIMARY KEY,
    studente    TEXT    NOT NULL REFERENCES studente(nome),
    punti       INTEGER NOT NULL,
    professore  TEXT    NOT NULL REFERENCES professore(nome)
);

INSERT INTO studente (nome, casa, anno) VALUES
${righeStudenti};

INSERT INTO professore (nome) VALUES
${righeProfessori};

INSERT INTO assegnazione (id, studente, punti, professore) VALUES
${righeAssegnazioni};
`;
}

function casaAttributo(studenti, case_) {
  const casa = new Map(case_.map((c) => [c.nome, c]));
  const righe = studenti
    .map((s) => {
      const c = casa.get(s.casa);
      return `    (${q(s.nome)}, ${q(s.casa)}, ${q(c.colori)}, ${q(c.animale)}, ${s.anno})`;
    })
    .join(',\n');

  return `-- Dataset «casa-attributo» — Volume 3, lezione «Entità e attributi».
-- La casa come attributo di studente: nome, colori e animale della casa sono
-- colonne di studente e si ripetono in ogni riga. Non esiste una tabella delle case.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json. Non modificarlo a mano:
-- cambia i JSON e lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome          TEXT    PRIMARY KEY,
    casa          TEXT    NOT NULL,
    colori_casa   TEXT    NOT NULL,
    animale_casa  TEXT    NOT NULL,
    anno          INTEGER NOT NULL
);

INSERT INTO studente (nome, casa, colori_casa, animale_casa, anno) VALUES
${righe};
`;
}

function casaEntita(studenti, case_) {
  const righeCase = case_
    .map((c) => `    (${q(c.nome)}, ${q(c.colori)}, ${q(c.animale)})`)
    .join(',\n');
  const righeStudenti = studenti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno})`)
    .join(',\n');

  return `-- Dataset «casa-entita» — Volume 3, lezione «Entità e attributi».
-- La casa come entità: colori e animale stanno una volta sola nella tabella
-- casa, e studente la nomina soltanto.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json. Non modificarlo a mano:
-- cambia i JSON e lancia \`npm run archivio:sql\`.

CREATE TABLE casa (
    nome     TEXT PRIMARY KEY,
    colori   TEXT NOT NULL,
    animale  TEXT NOT NULL
);

CREATE TABLE studente (
    nome  TEXT    PRIMARY KEY,
    casa  TEXT    NOT NULL REFERENCES casa(nome),
    anno  INTEGER NOT NULL
);

INSERT INTO casa (nome, colori, animale) VALUES
${righeCase};

INSERT INTO studente (nome, casa, anno) VALUES
${righeStudenti};
`;
}

/**
 * Corsi dei due anni presenti in studenti.json, con il professore che li
 * tiene. Un corso è identificato da materia e anno.
 */
const MATERIE = [
  ['Erbologia', 'Sprout'],
  ['Incantesimi', 'Flitwick'],
  ['Pozioni', 'Piton'],
  ['Trasfigurazione', 'McGonagall'],
];

/** Voti in decimi, nell'ordine di MATERIE. Inventati per la lezione. */
const VOTI = {
  'Harry Potter': [6, 7, 5, 6],
  'Hermione Granger': [9, 10, 9, 10],
  'Ron Weasley': [6, 6, 5, 5],
  'Neville Longbottom': [10, 5, 4, 5],
  'Draco Malfoy': [6, 7, 9, 7],
  'Padma Patil': [8, 9, 7, 8],
  'Fred Weasley': [5, 7, 6, 6],
  'George Weasley': [5, 7, 6, 6],
  'Cedric Diggory': [8, 8, 7, 8],
};

/** I due James Potter: il padre di Harry e suo figlio. */
const JAMES = [
  { nome: 'James Potter', casa: 'Grifondoro', anno: 1 },
  { nome: 'James Potter', casa: 'Grifondoro', anno: 1 },
];

function omonimi(studenti, punti) {
  const tutti = [...studenti, ...JAMES];
  const righeStudenti = tutti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno})`)
    .join(',\n');
  const professori = [...new Set(punti.map((r) => r.professore))];
  const righeProfessori = professori.map((p) => `    (${q(p)})`).join(',\n');
  const assegnazioni = [
    ...punti,
    { studente: 'James Potter', punti: 10, professore: 'McGonagall' },
  ];
  const righeAssegnazioni = assegnazioni
    .map(
      (r, i) =>
        `    (${i + 1}, ${q(r.studente)}, ${r.punti}, ${q(r.professore)})`,
    )
    .join(',\n');

  return `-- Dataset «omonimi» — Volume 3, lezione «Identificare senza ambiguità: le chiavi».
-- Il registro dei punti con la tabella studente SENZA chiave: i due James
-- Potter (il padre di Harry e suo figlio) sono due righe uguali, e
-- l'assegnazione di dieci punti a «James Potter» si aggancia a entrambe.
-- Senza chiave su studente.nome, assegnazione.studente non può avere il
-- vincolo di chiave esterna (SQLite lo rifiuterebbe come «foreign key mismatch»).
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,punti}.json. Non modificarlo a mano:
-- cambia i JSON (o JAMES nello script) e lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome  TEXT    NOT NULL,
    casa  TEXT    NOT NULL,
    anno  INTEGER NOT NULL
);

CREATE TABLE professore (
    nome  TEXT    PRIMARY KEY
);

CREATE TABLE assegnazione (
    id          INTEGER PRIMARY KEY,
    studente    TEXT    NOT NULL,
    punti       INTEGER NOT NULL,
    professore  TEXT    NOT NULL REFERENCES professore(nome)
);

INSERT INTO studente (nome, casa, anno) VALUES
${righeStudenti};

INSERT INTO professore (nome) VALUES
${righeProfessori};

INSERT INTO assegnazione (id, studente, punti, professore) VALUES
${righeAssegnazioni};
`;
}

function controllaVoti(studenti) {
  for (const s of studenti) {
    if (!VOTI[s.nome]) {
      throw new Error(`${s.nome} è in studenti.json ma non ha voti in VOTI`);
    }
  }
}

function corsiColonna(studenti) {
  controllaVoti(studenti);
  const elenco = MATERIE.map(([m]) => m).join(', ');
  const righe = studenti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno}, ${q(elenco)})`)
    .join(',\n');

  return `-- Dataset «corsi-colonna» — Volume 3, lezione «Le associazioni molti a molti».
-- I corsi seguiti da ogni studente scritti in una sola colonna di testo: è
-- l'errore che la lezione mostra (nessuna cella è uguale a 'Pozioni').
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/studenti.json e da MATERIE nello script.
-- Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome   TEXT    PRIMARY KEY,
    casa   TEXT    NOT NULL,
    anno   INTEGER NOT NULL,
    corsi  TEXT    NOT NULL
);

INSERT INTO studente (nome, casa, anno, corsi) VALUES
${righe};
`;
}

function iscrizione(studenti) {
  controllaVoti(studenti);
  const anni = [...new Set(studenti.map((s) => s.anno))].sort();
  const righeStudenti = studenti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno})`)
    .join(',\n');
  const righeCorsi = anni
    .flatMap((a) => MATERIE.map(([m, p]) => `    (${q(m)}, ${a}, ${q(p)})`))
    .join(',\n');
  const righeIscrizioni = studenti
    .flatMap((s) =>
      MATERIE.map(
        ([m], i) =>
          `    (${q(s.nome)}, ${q(m)}, ${s.anno}, ${VOTI[s.nome][i]})`,
      ),
    )
    .join(',\n');

  return `-- Dataset «iscrizione» — Volume 3, lezione «Le associazioni molti a molti».
-- L'associazione molti a molti fra studente e corso, con il voto: una riga
-- di iscrizione per ogni coppia studente–corso. Il corso è identificato da
-- materia e anno.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/studenti.json e da MATERIE e VOTI nello script.
-- Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome  TEXT    PRIMARY KEY,
    casa  TEXT    NOT NULL,
    anno  INTEGER NOT NULL
);

CREATE TABLE corso (
    materia     TEXT    NOT NULL,
    anno        INTEGER NOT NULL,
    professore  TEXT    NOT NULL,
    PRIMARY KEY (materia, anno)
);

CREATE TABLE iscrizione (
    studente  TEXT    NOT NULL REFERENCES studente(nome),
    materia   TEXT    NOT NULL,
    anno      INTEGER NOT NULL,
    voto      INTEGER NOT NULL,
    PRIMARY KEY (studente, materia, anno),
    FOREIGN KEY (materia, anno) REFERENCES corso(materia, anno)
);

INSERT INTO studente (nome, casa, anno) VALUES
${righeStudenti};

INSERT INTO corso (materia, anno, professore) VALUES
${righeCorsi};

INSERT INTO iscrizione (studente, materia, anno, voto) VALUES
${righeIscrizioni};
`;
}

/**
 * Studenti del 1995-96 (anno di *L'Ordine della Fenice*) con il Patronus.
 * `patronus: null` è il valore che manca. Draco non ha un Patronus secondo
 * J. K. Rowling (citata da HP Lexicon); a Neville nessuna fonte, libri compresi,
 * ne assegna uno. Ron (terrier Jack Russell) e Ginny
 * (cavallo) hanno la forma da Rowling e dal sito ufficiale, non da un
 * capitolo. Fonti e date della verifica: pm/piano-2026-10-capitolo-3.md.
 */
const PATRONUS = [
  { nome: 'Harry Potter', casa: 'Grifondoro', anno: 5, patronus: 'cervo' },
  { nome: 'Hermione Granger', casa: 'Grifondoro', anno: 5, patronus: 'lontra' },
  { nome: 'Ron Weasley', casa: 'Grifondoro', anno: 5, patronus: 'terrier' },
  { nome: 'Ginny Weasley', casa: 'Grifondoro', anno: 4, patronus: 'cavallo' },
  { nome: 'Luna Lovegood', casa: 'Corvonero', anno: 4, patronus: 'lepre' },
  { nome: 'Cho Chang', casa: 'Corvonero', anno: 6, patronus: 'cigno' },
  { nome: 'Seamus Finnigan', casa: 'Grifondoro', anno: 5, patronus: 'volpe' },
  {
    nome: 'Ernie Macmillan',
    casa: 'Tassofrasso',
    anno: 5,
    patronus: 'cinghiale',
  },
  { nome: 'Neville Longbottom', casa: 'Grifondoro', anno: 5, patronus: null },
  { nome: 'Draco Malfoy', casa: 'Serpeverde', anno: 5, patronus: null },
];

function patronus(case_) {
  const note = new Set(case_.map((c) => c.nome));
  for (const s of PATRONUS) {
    if (!note.has(s.casa)) {
      throw new Error(
        `${s.nome}: casa «${s.casa}» in PATRONUS, che non è in case.json`,
      );
    }
  }
  const righeCase = case_
    .map((c) => `    (${q(c.nome)}, ${q(c.colori)}, ${q(c.animale)})`)
    .join(',\n');
  const righeStudenti = PATRONUS.map(
    (s) =>
      `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno}, ${s.patronus === null ? 'NULL' : q(s.patronus)})`,
  ).join(',\n');

  return `-- Dataset «patronus» — Volume 3, lezione «Il valore che non c'è: NULL».
-- Gli studenti dell'Esercito di Silente nel 1995-96, più Draco Malfoy, con il
-- loro Patronus. Draco non ne ha uno secondo J. K. Rowling (citata da HP
-- Lexicon); a Neville nessuna fonte ne assegna uno. La loro cella è NULL.
-- La casa di studente è una chiave esterna senza NOT NULL: una riga può non
-- nominare nessuna casa, ed è accettata.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da case.json e da
-- PATRONUS nello script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE casa (
    nome     TEXT PRIMARY KEY,
    colori   TEXT NOT NULL,
    animale  TEXT NOT NULL
);

CREATE TABLE studente (
    nome      TEXT    PRIMARY KEY,
    casa      TEXT    REFERENCES casa(nome),
    anno      INTEGER NOT NULL,
    patronus  TEXT
);

INSERT INTO casa (nome, colori, animale) VALUES
${righeCase};

INSERT INTO studente (nome, casa, anno, patronus) VALUES
${righeStudenti};
`;
}

/**
 * Righe della pagella: una per voto, nell'ordine di studenti.json e di
 * MATERIE. L'anno è quello di corso dello studente. Colori e animale della
 * casa vengono da case.json: nella pagella si ripetono a ogni riga.
 */
function righePagella(studenti, case_) {
  controllaVoti(studenti);
  const casa = new Map(case_.map((c) => [c.nome, c]));
  return studenti.flatMap((s) =>
    MATERIE.map(([materia, professore], i) => ({
      studente: s.nome,
      anno: s.anno,
      casa: s.casa,
      colori: casa.get(s.casa).colori,
      animale: casa.get(s.casa).animale,
      materia,
      professore,
      voto: VOTI[s.nome][i],
    })),
  );
}

function pagella(studenti, case_) {
  const righe = righePagella(studenti, case_)
    .map(
      (r) =>
        `    (${q(r.studente)}, ${r.anno}, ${q(r.casa)}, ${q(r.colori)}, ${q(r.animale)}, ${q(r.materia)}, ${q(r.professore)}, ${r.voto})`,
    )
    .join(',\n');

  return `-- Dataset «pagella» — Volume 3, capitolo «Normalizzare».
-- Tutto ciò che serve a stampare le pagelle di fine anno in una relazione
-- sola, una riga per voto: studente, casa (con colori e animale), materia
-- (con professore), voto. Rispetta le regole del capitolo 3 (un valore per
-- cella, chiave primaria su studente e materia, nessun NULL) e ha le tre
-- anomalie: la casa di uno studente sta in quattro righe, i colori di una
-- casa in tante righe quante sono le coppie studente-materia, e una materia
-- senza voti non ha un posto dove stare.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE pagella (
    studente      TEXT    NOT NULL,
    anno          INTEGER NOT NULL,
    casa          TEXT    NOT NULL,
    colori_casa   TEXT    NOT NULL,
    animale_casa  TEXT    NOT NULL,
    materia       TEXT    NOT NULL,
    professore    TEXT    NOT NULL,
    voto          INTEGER NOT NULL,
    PRIMARY KEY (studente, materia)
);

INSERT INTO pagella (studente, anno, casa, colori_casa, animale_casa, materia, professore, voto) VALUES
${righe};
`;
}

function pagellaPerStudente(studenti, case_) {
  controllaVoti(studenti);
  const casa = new Map(case_.map((c) => [c.nome, c]));
  const materie = MATERIE.map(([m]) => m).join(', ');
  const professori = MATERIE.map(([, p]) => p).join(', ');
  const righe = studenti
    .map((s) => {
      const c = casa.get(s.casa);
      const voti = VOTI[s.nome].join(', ');
      return `    (${q(s.nome)}, ${s.anno}, ${q(s.casa)}, ${q(c.colori)}, ${q(c.animale)}, ${q(materie)}, ${q(professori)}, ${q(voti)})`;
    })
    .join(',\n');

  return `-- Dataset «pagella-per-studente» — Volume 3, lezione «Prima, seconda e terza
-- forma normale». La pagella prima della prima forma normale: una riga per
-- studente, come una pagella di carta, con materie, professori e voti scritti
-- in una cella ciascuno, nello stesso ordine. Nessuna cella è uguale a
-- 'Pozioni'; una riga per studente e materia dà il dataset «pagella».
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE pagella (
    studente      TEXT    PRIMARY KEY,
    anno          INTEGER NOT NULL,
    casa          TEXT    NOT NULL,
    colori_casa   TEXT    NOT NULL,
    animale_casa  TEXT    NOT NULL,
    materie       TEXT    NOT NULL,
    professori    TEXT    NOT NULL,
    voti          TEXT    NOT NULL
);

INSERT INTO pagella (studente, anno, casa, colori_casa, animale_casa, materie, professori, voti) VALUES
${righe};
`;
}

function pagellaSeconda(studenti, case_) {
  const righe = righePagella(studenti, case_);
  const righeStudenti = studenti
    .map((s) => {
      const r = righe.find((x) => x.studente === s.nome);
      return `    (${q(s.nome)}, ${s.anno}, ${q(s.casa)}, ${q(r.colori)}, ${q(r.animale)})`;
    })
    .join(',\n');
  const righeMaterie = MATERIE.map(([m, p]) => `    (${q(m)}, ${q(p)})`).join(
    ',\n',
  );
  const righeVoti = righe
    .map((r) => `    (${q(r.studente)}, ${q(r.materia)}, ${r.voto})`)
    .join(',\n');

  return `-- Dataset «pagella-seconda» — Volume 3, capitolo «Normalizzare».
-- La pagella in seconda forma normale: lo studente (con casa, colori e
-- animale), la materia (con il professore) e il voto, che nomina i due. Resta
-- una dipendenza transitiva: la casa determina colori e animale.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE studente (
    nome          TEXT    PRIMARY KEY,
    anno          INTEGER NOT NULL,
    casa          TEXT    NOT NULL,
    colori_casa   TEXT    NOT NULL,
    animale_casa  TEXT    NOT NULL
);

CREATE TABLE materia (
    nome        TEXT PRIMARY KEY,
    professore  TEXT NOT NULL
);

CREATE TABLE voto (
    studente  TEXT    NOT NULL REFERENCES studente(nome),
    materia   TEXT    NOT NULL REFERENCES materia(nome),
    voto      INTEGER NOT NULL,
    PRIMARY KEY (studente, materia)
);

INSERT INTO studente (nome, anno, casa, colori_casa, animale_casa) VALUES
${righeStudenti};

INSERT INTO materia (nome, professore) VALUES
${righeMaterie};

INSERT INTO voto (studente, materia, voto) VALUES
${righeVoti};
`;
}

function pagellaTerza(studenti, case_) {
  const righe = righePagella(studenti, case_);
  const righeCase = case_
    .map((c) => `    (${q(c.nome)}, ${q(c.colori)}, ${q(c.animale)})`)
    .join(',\n');
  const righeStudenti = studenti
    .map((s) => `    (${q(s.nome)}, ${s.anno}, ${q(s.casa)})`)
    .join(',\n');
  const righeMaterie = MATERIE.map(([m, p]) => `    (${q(m)}, ${q(p)})`).join(
    ',\n',
  );
  const righeVoti = righe
    .map((r) => `    (${q(r.studente)}, ${q(r.materia)}, ${r.voto})`)
    .join(',\n');

  return `-- Dataset «pagella-terza» — Volume 3, capitolo «Normalizzare».
-- La pagella in terza forma normale: la casa ha la sua relazione (colori e
-- animale una volta sola), lo studente la nomina, il voto nomina studente e
-- materia. È lo schema a cui arrivano i capitoli 2 e 3.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE casa (
    nome     TEXT PRIMARY KEY,
    colori   TEXT NOT NULL,
    animale  TEXT NOT NULL
);

CREATE TABLE studente (
    nome  TEXT    PRIMARY KEY,
    anno  INTEGER NOT NULL,
    casa  TEXT    NOT NULL REFERENCES casa(nome)
);

CREATE TABLE materia (
    nome        TEXT PRIMARY KEY,
    professore  TEXT NOT NULL
);

CREATE TABLE voto (
    studente  TEXT    NOT NULL REFERENCES studente(nome),
    materia   TEXT    NOT NULL REFERENCES materia(nome),
    voto      INTEGER NOT NULL,
    PRIMARY KEY (studente, materia)
);

INSERT INTO casa (nome, colori, animale) VALUES
${righeCase};

INSERT INTO studente (nome, anno, casa) VALUES
${righeStudenti};

INSERT INTO materia (nome, professore) VALUES
${righeMaterie};

INSERT INTO voto (studente, materia, voto) VALUES
${righeVoti};
`;
}

/**
 * Chi ha tenuto le tre materie dal 1991-92 (anno de *La pietra filosofale*) al
 * 1996-97 (*Il principe mezzosangue*). Nomi della seconda traduzione Salani
 * (Quirrell, Lockhart, Slughorn; Lupin, Moody, Umbridge e Piton non cambiano).
 * Nel 1994-95 «Moody» è Barty Crouch Jr. sotto Polisucco: per la scuola è
 * Moody. Fonti e date della verifica: pm/piano-2026-12-capitolo-4/progetto.md.
 */
const INSEGNAMENTO = [
  ['1991-92', 'Quirrell', 'Piton'],
  ['1992-93', 'Lockhart', 'Piton'],
  ['1993-94', 'Lupin', 'Piton'],
  ['1994-95', 'Moody', 'Piton'],
  ['1995-96', 'Umbridge', 'Piton'],
  ['1996-97', 'Piton', 'Slughorn'],
].flatMap(([anno, difesa, pozioni]) => [
  ['Pozioni', anno, pozioni],
  ['Difesa contro le Arti Oscure', anno, difesa],
  ['Trasfigurazione', anno, 'McGonagall'],
]);

function insegnamento() {
  const righe = INSEGNAMENTO.map(
    ([m, a, p]) => `    (${q(m)}, ${q(a)}, ${q(p)})`,
  ).join(',\n');

  return `-- Dataset «insegnamento» — Volume 3, capitolo «Normalizzare».
-- Chi ha tenuto Pozioni, Difesa contro le Arti Oscure e Trasfigurazione dal
-- 1991-92 al 1996-97. Una materia ha un professore per anno, non uno solo:
-- nella pagella (un anno solo) «la materia determina il professore» regge,
-- qui no.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da INSEGNAMENTO nello
-- script. Non modificarlo a mano: lancia \`npm run archivio:sql\`.

CREATE TABLE insegnamento (
    materia         TEXT NOT NULL,
    anno_scolastico TEXT NOT NULL,
    professore      TEXT NOT NULL,
    PRIMARY KEY (materia, anno_scolastico)
);

INSERT INTO insegnamento (materia, anno_scolastico, professore) VALUES
${righe};
`;
}

/**
 * Il ricettario della classe di Pozioni. Le pozioni e gli ingredienti sono
 * quelli dei libri (ricetta abbreviata: non ci sono tutti gli ingredienti);
 * quantità, armadi e custodi sono un'ipotesi del dominio («immaginiamo
 * che…»). «sanguisughe» sta in due pozioni: nella Restringente il libro
 * nomina il succo di sanguisuga, qui semplificato. Fonti e date della
 * verifica: pm/piano-2026-12-capitolo-4/progetto.md.
 */
const POZIONI = [
  ['Pozione Polisucco', "cambiare aspetto, fino a prendere quello d'altri"],
  ['Pozione Restringente', 'rimpicciolire chi la beve'],
];

/** Ingrediente → armadio in cui sta. */
const INGREDIENTI = [
  ['mosche crisope', 'armadio 3'],
  ['sanguisughe', 'armadio 3'],
  ['bruchi', 'armadio 3'],
  ['corno di bicorno', 'armadio 1'],
  ["pelle di serpente d'albero", 'armadio 1'],
  ['milza di topo', 'armadio 4'],
  ['poligono', 'armadio 2'],
  ['radici di margherita', 'armadio 2'],
  ['fico avvizzito', 'armadio 2'],
];

/** Armadio → chi ne tiene la chiave. Un custode ha due armadi. */
const ARMADI = [
  ['armadio 1', 'Piton'],
  ['armadio 2', 'Sprout'],
  ['armadio 3', 'Hagrid'],
  ['armadio 4', 'Piton'],
];

/** Pozione, ingrediente, quantità (in pezzi), nell'ordine del ricettario. */
const DOSI = [
  ['Pozione Polisucco', 'mosche crisope', 4],
  ['Pozione Polisucco', 'sanguisughe', 2],
  ['Pozione Polisucco', 'corno di bicorno', 1],
  ['Pozione Polisucco', 'poligono', 3],
  ['Pozione Polisucco', "pelle di serpente d'albero", 5],
  ['Pozione Restringente', 'radici di margherita', 2],
  ['Pozione Restringente', 'fico avvizzito', 1],
  ['Pozione Restringente', 'bruchi', 6],
  ['Pozione Restringente', 'milza di topo', 7],
  ['Pozione Restringente', 'sanguisughe', 3],
];

function controllaRicettario() {
  const pozioni = new Set(POZIONI.map(([n]) => n));
  const ingredienti = new Map(INGREDIENTI);
  const armadi = new Set(ARMADI.map(([n]) => n));
  for (const [i, a] of INGREDIENTI) {
    if (!armadi.has(a)) {
      throw new Error(`${i}: armadio «${a}» in INGREDIENTI, non in ARMADI`);
    }
  }
  const viste = new Set();
  for (const [p, i] of DOSI) {
    if (!pozioni.has(p)) throw new Error(`DOSI nomina «${p}», non in POZIONI`);
    if (!ingredienti.has(i)) {
      throw new Error(`DOSI nomina «${i}», non in INGREDIENTI`);
    }
    if (viste.has(`${p}|${i}`)) {
      throw new Error(`DOSI ripete ${p} / ${i}`);
    }
    viste.add(`${p}|${i}`);
  }
  // La decomposizione sbagliata deve poter dimostrare qualcosa: la stessa
  // quantità in due pozioni diverse, per due ingredienti diversi.
  const pozioniPerQuantita = new Map();
  for (const [p, , n] of DOSI) {
    pozioniPerQuantita.set(
      n,
      new Set([...(pozioniPerQuantita.get(n) ?? []), p]),
    );
  }
  if (![...pozioniPerQuantita.values()].some((s) => s.size > 1)) {
    throw new Error('DOSI: nessuna quantità compare in due pozioni diverse');
  }
}

function ricettario() {
  controllaRicettario();
  const armadioDi = new Map(INGREDIENTI);
  const custodeDi = new Map(ARMADI);

  const righeGrezze = POZIONI.map(([nome, effetto]) => {
    const celle = DOSI.filter(([p]) => p === nome)
      .map(([, i, n]) => {
        const a = armadioDi.get(i);
        return `${i} (${n}; ${a}; ${custodeDi.get(a)})`;
      })
      .join(', ');
    return `    (${q(nome)}, ${q(effetto)}, ${q(celle)})`;
  }).join(',\n');

  const effettoDi = new Map(POZIONI);
  const righePiatte = DOSI.map(([p, i, n]) => {
    const a = armadioDi.get(i);
    return `    (${q(p)}, ${q(effettoDi.get(p))}, ${q(i)}, ${n}, ${q(a)}, ${q(custodeDi.get(a))})`;
  }).join(',\n');

  const righePozioni = POZIONI.map(([n, e]) => `    (${q(n)}, ${q(e)})`).join(
    ',\n',
  );
  const righeIngredienti = INGREDIENTI.map(
    ([n, a]) => `    (${q(n)}, ${q(a)})`,
  ).join(',\n');
  const righeArmadi = ARMADI.map(([n, c]) => `    (${q(n)}, ${q(c)})`).join(
    ',\n',
  );
  const righeDosi = DOSI.map(
    ([p, i, n]) => `    (${q(p)}, ${q(i)}, ${n})`,
  ).join(',\n');
  const righePerPozione = [...new Set(DOSI.map(([p, , n]) => `${p}|${n}`))]
    .map((x) => x.split('|'))
    .map(([p, n]) => `    (${q(p)}, ${n})`)
    .join(',\n');
  const righePerIngrediente = [...new Set(DOSI.map(([, i, n]) => `${i}|${n}`))]
    .map((x) => x.split('|'))
    .map(([i, n]) => `    (${q(i)}, ${n})`)
    .join(',\n');

  return `-- Dataset «ricettario» — Volume 3, capitolo «Normalizzare».
-- Il ricettario della classe di Pozioni, in quattro forme:
--   ricettario                    gli ingredienti di ogni pozione in una cella;
--   ricettario_1nf                una riga per ingrediente (prima forma normale);
--   pozione, ingrediente,         la decomposizione giusta (terza forma
--   armadio, dose                 normale), ricomponibile senza perdere né
--                                 inventare righe;
--   quantita_per_pozione,         la decomposizione sbagliata, tagliata sulla
--   quantita_per_ingrediente      quantità: ricomposta dà righe in più.
-- Quantità, armadi e custodi sono un'ipotesi del dominio.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da POZIONI,
-- INGREDIENTI, ARMADI e DOSI nello script. Non modificarlo a mano: lancia
-- \`npm run archivio:sql\`.

CREATE TABLE ricettario (
    pozione      TEXT PRIMARY KEY,
    effetto      TEXT NOT NULL,
    ingredienti  TEXT NOT NULL
);

CREATE TABLE ricettario_1nf (
    pozione      TEXT    NOT NULL,
    effetto      TEXT    NOT NULL,
    ingrediente  TEXT    NOT NULL,
    quantita     INTEGER NOT NULL,
    armadio      TEXT    NOT NULL,
    custode      TEXT    NOT NULL,
    PRIMARY KEY (pozione, ingrediente)
);

CREATE TABLE pozione (
    nome     TEXT PRIMARY KEY,
    effetto  TEXT NOT NULL
);

CREATE TABLE armadio (
    nome     TEXT PRIMARY KEY,
    custode  TEXT NOT NULL
);

CREATE TABLE ingrediente (
    nome     TEXT PRIMARY KEY,
    armadio  TEXT NOT NULL REFERENCES armadio(nome)
);

CREATE TABLE dose (
    pozione      TEXT    NOT NULL REFERENCES pozione(nome),
    ingrediente  TEXT    NOT NULL REFERENCES ingrediente(nome),
    quantita     INTEGER NOT NULL,
    PRIMARY KEY (pozione, ingrediente)
);

CREATE TABLE quantita_per_pozione (
    pozione   TEXT    NOT NULL,
    quantita  INTEGER NOT NULL,
    PRIMARY KEY (pozione, quantita)
);

CREATE TABLE quantita_per_ingrediente (
    ingrediente  TEXT    NOT NULL,
    quantita     INTEGER NOT NULL,
    PRIMARY KEY (ingrediente, quantita)
);

INSERT INTO ricettario (pozione, effetto, ingredienti) VALUES
${righeGrezze};

INSERT INTO ricettario_1nf (pozione, effetto, ingrediente, quantita, armadio, custode) VALUES
${righePiatte};

INSERT INTO pozione (nome, effetto) VALUES
${righePozioni};

INSERT INTO armadio (nome, custode) VALUES
${righeArmadi};

INSERT INTO ingrediente (nome, armadio) VALUES
${righeIngredienti};

INSERT INTO dose (pozione, ingrediente, quantita) VALUES
${righeDosi};

INSERT INTO quantita_per_pozione (pozione, quantita) VALUES
${righePerPozione};

INSERT INTO quantita_per_ingrediente (ingrediente, quantita) VALUES
${righePerIngrediente};
`;
}

function clessidre(studenti, punti, case_) {
  const totale = new Map(case_.map((c) => [c.nome, 0]));
  for (const r of punti) {
    if (!totale.has(r.casa)) {
      throw new Error(`punti.json: casa «${r.casa}» non è in case.json`);
    }
    totale.set(r.casa, totale.get(r.casa) + r.punti);
  }
  const professori = [...new Set(punti.map((r) => r.professore))];

  const righeCase = case_
    .map((c) => `    (${q(c.nome)}, ${totale.get(c.nome)})`)
    .join(',\n');
  const righeStudenti = studenti
    .map((s) => `    (${q(s.nome)}, ${q(s.casa)}, ${s.anno})`)
    .join(',\n');
  const righeProfessori = professori.map((p) => `    (${q(p)})`).join(',\n');
  const righeAssegnazioni = punti
    .map(
      (r, i) =>
        `    (${i + 1}, ${q(r.studente)}, ${r.punti}, ${q(r.professore)})`,
    )
    .join(',\n');

  return `-- Dataset «clessidre» — Volume 3, capitolo «Normalizzare».
-- Il registro dei punti di «registro-punti» più il totale di ogni casa tenuto
-- accanto: una copia fatta apposta, come le clessidre della scuola, che si
-- leggono con un colpo d'occhio invece di sommare tutte le assegnazioni. Il
-- totale è coerente con le assegnazioni finché nessuno ne aggiunge una senza
-- aggiornarlo.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,punti,case}.json. Non modificarlo a
-- mano: cambia i JSON e lancia \`npm run archivio:sql\`.

CREATE TABLE casa (
    nome    TEXT    PRIMARY KEY,
    totale  INTEGER NOT NULL
);

CREATE TABLE studente (
    nome  TEXT    PRIMARY KEY,
    casa  TEXT    NOT NULL REFERENCES casa(nome),
    anno  INTEGER NOT NULL
);

CREATE TABLE professore (
    nome  TEXT PRIMARY KEY
);

CREATE TABLE assegnazione (
    id          INTEGER PRIMARY KEY,
    studente    TEXT    NOT NULL REFERENCES studente(nome),
    punti       INTEGER NOT NULL,
    professore  TEXT    NOT NULL REFERENCES professore(nome)
);

INSERT INTO casa (nome, totale) VALUES
${righeCase};

INSERT INTO studente (nome, casa, anno) VALUES
${righeStudenti};

INSERT INTO professore (nome) VALUES
${righeProfessori};

INSERT INTO assegnazione (id, studente, punti, professore) VALUES
${righeAssegnazioni};
`;
}

function generate() {
  const studenti = leggi(studentiPath);
  const punti = leggi(puntiPath);
  const case_ = leggi(casePath);

  const note = new Set(case_.map((c) => c.nome));
  for (const s of studenti) {
    if (!note.has(s.casa)) {
      throw new Error(
        `${s.nome}: casa «${s.casa}» in studenti.json, che non è in case.json`,
      );
    }
  }

  return {
    'registro-punti.sql': registroPunti(studenti, punti),
    'casa-attributo.sql': casaAttributo(studenti, case_),
    'casa-entita.sql': casaEntita(studenti, case_),
    'omonimi.sql': omonimi(studenti, punti),
    'corsi-colonna.sql': corsiColonna(studenti),
    'iscrizione.sql': iscrizione(studenti),
    'patronus.sql': patronus(case_),
    'pagella-per-studente.sql': pagellaPerStudente(studenti, case_),
    'pagella.sql': pagella(studenti, case_),
    'pagella-seconda.sql': pagellaSeconda(studenti, case_),
    'pagella-terza.sql': pagellaTerza(studenti, case_),
    'insegnamento.sql': insegnamento(),
    'ricettario.sql': ricettario(),
    'clessidre.sql': clessidre(studenti, punti, case_),
  };
}

const seed = generate();

if (process.argv.includes('--check')) {
  let ok = true;
  for (const [nome, atteso] of Object.entries(seed)) {
    const path = join(outDir, nome);
    const attuale = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (attuale !== atteso) {
      console.error(
        `${nome} non coincide con i JSON dell'archivio. ` +
          'Rigeneralo con: npm run archivio:sql',
      );
      ok = false;
    } else {
      console.log(`✓ ${nome} è allineato ai JSON dell'archivio`);
    }
  }
  if (!ok) process.exit(1);
} else {
  mkdirSync(outDir, { recursive: true });
  for (const [nome, contenuto] of Object.entries(seed)) {
    writeFileSync(join(outDir, nome), contenuto);
    console.log(`✓ static/sql-datasets/archivista/${nome}`);
  }
}
