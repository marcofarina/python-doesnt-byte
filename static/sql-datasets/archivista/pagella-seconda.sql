-- Dataset «pagella-seconda» — Volume 3, capitolo «Normalizzare».
-- La pagella in seconda forma normale: lo studente (con casa, colori e
-- animale), la materia (con il professore) e il voto, che nomina i due. Resta
-- una dipendenza transitiva: la casa determina colori e animale.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia `npm run archivio:sql`.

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
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone'),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone'),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone'),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone'),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente'),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila'),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone'),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone'),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso');

INSERT INTO materia (nome, professore) VALUES
    ('Erbologia', 'Sprout'),
    ('Incantesimi', 'Flitwick'),
    ('Pozioni', 'Piton'),
    ('Trasfigurazione', 'McGonagall');

INSERT INTO voto (studente, materia, voto) VALUES
    ('Harry Potter', 'Erbologia', 6),
    ('Harry Potter', 'Incantesimi', 7),
    ('Harry Potter', 'Pozioni', 5),
    ('Harry Potter', 'Trasfigurazione', 6),
    ('Hermione Granger', 'Erbologia', 9),
    ('Hermione Granger', 'Incantesimi', 10),
    ('Hermione Granger', 'Pozioni', 9),
    ('Hermione Granger', 'Trasfigurazione', 10),
    ('Ron Weasley', 'Erbologia', 6),
    ('Ron Weasley', 'Incantesimi', 6),
    ('Ron Weasley', 'Pozioni', 5),
    ('Ron Weasley', 'Trasfigurazione', 5),
    ('Neville Longbottom', 'Erbologia', 10),
    ('Neville Longbottom', 'Incantesimi', 5),
    ('Neville Longbottom', 'Pozioni', 4),
    ('Neville Longbottom', 'Trasfigurazione', 5),
    ('Draco Malfoy', 'Erbologia', 6),
    ('Draco Malfoy', 'Incantesimi', 7),
    ('Draco Malfoy', 'Pozioni', 9),
    ('Draco Malfoy', 'Trasfigurazione', 7),
    ('Padma Patil', 'Erbologia', 8),
    ('Padma Patil', 'Incantesimi', 9),
    ('Padma Patil', 'Pozioni', 7),
    ('Padma Patil', 'Trasfigurazione', 8),
    ('Fred Weasley', 'Erbologia', 5),
    ('Fred Weasley', 'Incantesimi', 7),
    ('Fred Weasley', 'Pozioni', 6),
    ('Fred Weasley', 'Trasfigurazione', 6),
    ('George Weasley', 'Erbologia', 5),
    ('George Weasley', 'Incantesimi', 7),
    ('George Weasley', 'Pozioni', 6),
    ('George Weasley', 'Trasfigurazione', 6),
    ('Cedric Diggory', 'Erbologia', 8),
    ('Cedric Diggory', 'Incantesimi', 8),
    ('Cedric Diggory', 'Pozioni', 7),
    ('Cedric Diggory', 'Trasfigurazione', 8);
