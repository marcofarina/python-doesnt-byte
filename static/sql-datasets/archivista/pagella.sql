-- Dataset «pagella» — Volume 3, capitolo «Normalizzare».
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
-- script. Non modificarlo a mano: lancia `npm run archivio:sql`.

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
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 6),
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 7),
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 5),
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 6),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 9),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 10),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 9),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 10),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 6),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 6),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 5),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 5),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 10),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 5),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 4),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 5),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente', 'Erbologia', 'Sprout', 6),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente', 'Incantesimi', 'Flitwick', 7),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente', 'Pozioni', 'Piton', 9),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente', 'Trasfigurazione', 'McGonagall', 7),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila', 'Erbologia', 'Sprout', 8),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila', 'Incantesimi', 'Flitwick', 9),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila', 'Pozioni', 'Piton', 7),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila', 'Trasfigurazione', 'McGonagall', 8),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 5),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 7),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 6),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 6),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia', 'Sprout', 5),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Incantesimi', 'Flitwick', 7),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Pozioni', 'Piton', 6),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Trasfigurazione', 'McGonagall', 6),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso', 'Erbologia', 'Sprout', 8),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso', 'Incantesimi', 'Flitwick', 8),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso', 'Pozioni', 'Piton', 7),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso', 'Trasfigurazione', 'McGonagall', 8);
