-- Dataset «ricettario» — Volume 3, capitolo «Normalizzare».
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
-- `npm run archivio:sql`.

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
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'mosche crisope (4; armadio 3; Hagrid), sanguisughe (2; armadio 3; Hagrid), corno di bicorno (1; armadio 1; Piton), poligono (3; armadio 2; Sprout), pelle di serpente d''albero (5; armadio 1; Piton)'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'radici di margherita (2; armadio 2; Sprout), fico avvizzito (1; armadio 2; Sprout), bruchi (6; armadio 3; Hagrid), milza di topo (7; armadio 4; Piton), sanguisughe (3; armadio 3; Hagrid)');

INSERT INTO ricettario_1nf (pozione, effetto, ingrediente, quantita, armadio, custode) VALUES
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'mosche crisope', 4, 'armadio 3', 'Hagrid'),
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'sanguisughe', 2, 'armadio 3', 'Hagrid'),
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'corno di bicorno', 1, 'armadio 1', 'Piton'),
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'poligono', 3, 'armadio 2', 'Sprout'),
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri', 'pelle di serpente d''albero', 5, 'armadio 1', 'Piton'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'radici di margherita', 2, 'armadio 2', 'Sprout'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'fico avvizzito', 1, 'armadio 2', 'Sprout'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'bruchi', 6, 'armadio 3', 'Hagrid'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'milza di topo', 7, 'armadio 4', 'Piton'),
    ('Pozione Restringente', 'rimpicciolire chi la beve', 'sanguisughe', 3, 'armadio 3', 'Hagrid');

INSERT INTO pozione (nome, effetto) VALUES
    ('Pozione Polisucco', 'cambiare aspetto, fino a prendere quello d''altri'),
    ('Pozione Restringente', 'rimpicciolire chi la beve');

INSERT INTO armadio (nome, custode) VALUES
    ('armadio 1', 'Piton'),
    ('armadio 2', 'Sprout'),
    ('armadio 3', 'Hagrid'),
    ('armadio 4', 'Piton');

INSERT INTO ingrediente (nome, armadio) VALUES
    ('mosche crisope', 'armadio 3'),
    ('sanguisughe', 'armadio 3'),
    ('bruchi', 'armadio 3'),
    ('corno di bicorno', 'armadio 1'),
    ('pelle di serpente d''albero', 'armadio 1'),
    ('milza di topo', 'armadio 4'),
    ('poligono', 'armadio 2'),
    ('radici di margherita', 'armadio 2'),
    ('fico avvizzito', 'armadio 2');

INSERT INTO dose (pozione, ingrediente, quantita) VALUES
    ('Pozione Polisucco', 'mosche crisope', 4),
    ('Pozione Polisucco', 'sanguisughe', 2),
    ('Pozione Polisucco', 'corno di bicorno', 1),
    ('Pozione Polisucco', 'poligono', 3),
    ('Pozione Polisucco', 'pelle di serpente d''albero', 5),
    ('Pozione Restringente', 'radici di margherita', 2),
    ('Pozione Restringente', 'fico avvizzito', 1),
    ('Pozione Restringente', 'bruchi', 6),
    ('Pozione Restringente', 'milza di topo', 7),
    ('Pozione Restringente', 'sanguisughe', 3);

INSERT INTO quantita_per_pozione (pozione, quantita) VALUES
    ('Pozione Polisucco', 4),
    ('Pozione Polisucco', 2),
    ('Pozione Polisucco', 1),
    ('Pozione Polisucco', 3),
    ('Pozione Polisucco', 5),
    ('Pozione Restringente', 2),
    ('Pozione Restringente', 1),
    ('Pozione Restringente', 6),
    ('Pozione Restringente', 7),
    ('Pozione Restringente', 3);

INSERT INTO quantita_per_ingrediente (ingrediente, quantita) VALUES
    ('mosche crisope', 4),
    ('sanguisughe', 2),
    ('corno di bicorno', 1),
    ('poligono', 3),
    ('pelle di serpente d''albero', 5),
    ('radici di margherita', 2),
    ('fico avvizzito', 1),
    ('bruchi', 6),
    ('milza di topo', 7),
    ('sanguisughe', 3);
