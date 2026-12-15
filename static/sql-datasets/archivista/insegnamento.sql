-- Dataset «insegnamento» — Volume 3, capitolo «Normalizzare».
-- Chi ha tenuto Pozioni, Difesa contro le Arti Oscure e Trasfigurazione dal
-- 1991-92 al 1996-97. Una materia ha un professore per anno, non uno solo:
-- nella pagella (un anno solo) «la materia determina il professore» regge,
-- qui no.
--
-- FILE GENERATO da scripts/archivio-sql.mjs a partire da INSEGNAMENTO nello
-- script. Non modificarlo a mano: lancia `npm run archivio:sql`.

CREATE TABLE insegnamento (
    materia         TEXT NOT NULL,
    anno_scolastico TEXT NOT NULL,
    professore      TEXT NOT NULL,
    PRIMARY KEY (materia, anno_scolastico)
);

INSERT INTO insegnamento (materia, anno_scolastico, professore) VALUES
    ('Pozioni', '1991-92', 'Piton'),
    ('Difesa contro le Arti Oscure', '1991-92', 'Quirrell'),
    ('Trasfigurazione', '1991-92', 'McGonagall'),
    ('Pozioni', '1992-93', 'Piton'),
    ('Difesa contro le Arti Oscure', '1992-93', 'Lockhart'),
    ('Trasfigurazione', '1992-93', 'McGonagall'),
    ('Pozioni', '1993-94', 'Piton'),
    ('Difesa contro le Arti Oscure', '1993-94', 'Lupin'),
    ('Trasfigurazione', '1993-94', 'McGonagall'),
    ('Pozioni', '1994-95', 'Piton'),
    ('Difesa contro le Arti Oscure', '1994-95', 'Moody'),
    ('Trasfigurazione', '1994-95', 'McGonagall'),
    ('Pozioni', '1995-96', 'Piton'),
    ('Difesa contro le Arti Oscure', '1995-96', 'Umbridge'),
    ('Trasfigurazione', '1995-96', 'McGonagall'),
    ('Pozioni', '1996-97', 'Slughorn'),
    ('Difesa contro le Arti Oscure', '1996-97', 'Piton'),
    ('Trasfigurazione', '1996-97', 'McGonagall');
