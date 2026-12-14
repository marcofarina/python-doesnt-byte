-- Dataset «pagella-per-studente» — Volume 3, lezione «Prima, seconda e terza
-- forma normale». La pagella prima della prima forma normale: una riga per
-- studente, come una pagella di carta, con materie, professori e voti scritti
-- in una cella ciascuno, nello stesso ordine. Nessuna cella è uguale a
-- 'Pozioni'; una riga per studente e materia dà il dataset «pagella».
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da
-- static/archivio/hogwarts/{studenti,case}.json e da MATERIE e VOTI nello
-- script. Non modificarlo a mano: lancia `npm run archivio:sql`.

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
    ('Harry Potter', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '6, 7, 5, 6'),
    ('Hermione Granger', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '9, 10, 9, 10'),
    ('Ron Weasley', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '6, 6, 5, 5'),
    ('Neville Longbottom', 1, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '10, 5, 4, 5'),
    ('Draco Malfoy', 1, 'Serpeverde', 'verde e argento', 'serpente', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '6, 7, 9, 7'),
    ('Padma Patil', 1, 'Corvonero', 'blu e bronzo', 'aquila', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '8, 9, 7, 8'),
    ('Fred Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '5, 7, 6, 6'),
    ('George Weasley', 3, 'Grifondoro', 'rosso e oro', 'leone', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '5, 7, 6, 6'),
    ('Cedric Diggory', 3, 'Tassofrasso', 'giallo e nero', 'tasso', 'Erbologia, Incantesimi, Pozioni, Trasfigurazione', 'Sprout, Flitwick, Piton, McGonagall', '8, 8, 7, 8');
