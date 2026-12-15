// releasesData.ts — dati della pagina "Note di rilascio" (/note-di-rilascio).
//
// Fonte dei dati: questo file, scritto a mano. La cronologia pubblica parte
// dalla v0.16.0, la prima versione per gli studenti; le versioni precedenti
// erano lavoro di cantiere e restano nei tag git e in pm/board.json.
//
// Chi lo aggiorna: la procedura di rilascio (fase R7 del piano 0.16.0 e ogni
// release futura). Aggiungi la voce nuova IN CIMA con `latest: true` e togli
// `latest` dalla precedente. Una voce può popolare più categorie; tutte sono
// opzionali. Scrivi solo ciò che è davvero online in quella versione.

import { type IconName } from '@site/src/components/Icon';

/** Le cinque famiglie di modifiche di un rilascio. */
export type ReleaseCategory =
  | 'new' // Novità
  | 'content' // Contenuti
  | 'improved' // Migliorato
  | 'fixed' // Correzioni
  | 'cleanup'; // Pulizia

/** Blocco "in evidenza" di un rilascio (hero della voce). */
export interface ReleaseFeature {
  title: string;
  body: string;
  /** Etichetta dell'anteprima (segnaposto a strisce). In futuro potrà
      diventare il path di uno screenshot reale. */
  shot?: string;
}

export interface Release {
  /** numero di versione senza la "v" iniziale (es. "1.0.0") */
  v: string;
  /** data in chiaro, italiana (es. "12 giugno 2026") */
  date: string;
  /** marca la voce come l'ultima pubblicata (badge + nodo evidenziato) */
  latest?: boolean;
  feature?: ReleaseFeature;
  /** voci per categoria; ogni categoria è opzionale */
  notes: Partial<Record<ReleaseCategory, string[]>>;
}

/** Ordine di visualizzazione delle categorie dentro una voce e nei filtri. */
export const CAT_ORDER: ReleaseCategory[] = [
  'new',
  'content',
  'improved',
  'fixed',
  'cleanup',
];

/** Etichetta + icona per ogni categoria. I colori vivono nella pagina, perché
    dipendono dal tema (light/dark). */
export const CATEGORY_META: Record<
  ReleaseCategory,
  { label: string; icon: IconName }
> = {
  new: { label: 'Novità', icon: 'sparkles' },
  content: { label: 'Contenuti', icon: 'book-open' },
  improved: { label: 'Migliorato', icon: 'arrow-trend-up' },
  fixed: { label: 'Correzioni', icon: 'wrench' },
  cleanup: { label: 'Pulizia', icon: 'broom-wide' },
};

export const RELEASES: Release[] = [
  {
    v: '0.27.1',
    date: '15 dicembre 2026',
    latest: true,
    notes: {
      improved: [
        'Biblioteca dell’Apprendista, «Il registro dei ninja della Foglia»: l’esercizio si apre con una sezione che spiega il mondo di Naruto a chi non lo conosce. Villaggi e kage, ranghi dei ninja, missioni e i tre tipi di jutsu.',
      ],
    },
  },
  {
    v: '0.27.0',
    date: '15 dicembre 2026',
    notes: {
      content: [
        'Manuale dell’Archivista, capitolo 4 «Normalizzare»: le lezioni «Le anomalie», «Le dipendenze funzionali», «Prima, seconda e terza forma normale» e «Normalizzare uno schema esistente». Si parte dalla pagella di fine anno e dal ricettario di Piton e si arriva a uno schema in terza forma normale, verificando ogni decomposizione con le query.',
        'Manuale dell’Archivista, capitolo 3: la lezione sul valore NULL è divisa in due. «Il valore che non c’è: NULL» spiega i confronti, IS NULL e la logica a tre valori; la nuova «Le colonne che ammettono NULL» spiega NOT NULL, la chiave esterna vuota e i diversi significati dello stesso NULL.',
        'Biblioteca dell’Apprendista: tre esercizi assegnati da «Prima, seconda e terza forma normale», a difficoltà crescente. Il registro dei ninja della Foglia, il torneo di Mario Kart della scuola e l’app del fantacalcio di classe: tre diagrammi E/R sbagliati da tradurre, analizzare e portare in terza forma normale.',
      ],
      fixed: [
        'Esercizi assegnati: in fondo a una lezione compaiono nello stesso ordine della barra laterale, dal più facile al più difficile, e non più in ordine alfabetico.',
      ],
    },
  },
  {
    v: '0.26.0',
    date: '1 dicembre 2026',
    notes: {
      new: [
        'Barra in alto: l’icona dello zaino porta alla pagina Zaino. Quando lo zaino ha un problema, per esempio manca la rete, il pallino rosso compare su questa icona e non più su quella del quaderno.',
      ],
      improved: [
        'Zaino: le quattro parole del codice si scrivono in quattro caselle, ciascuna con i suggerimenti dall’elenco delle parole. Incollato in una casella, il codice intero si divide da solo; per i codici vecchi di 20 caratteri c’è una casella sola.',
        'Zaino: per crearlo, o per cambiarne il codice, ci sono tre passi. Un avviso, le quattro parole da salvare, e una verifica in cui si riscrivono. Lo zaino nasce, o il codice cambia, solo se le parole riscritte sono giuste.',
        'Zaino: la pagina spiega che lo zaino è uno solo e che le stesse parole lo aprono nel libro e in SQL Academy, con l’elenco di quello che ogni sito ci tiene dentro.',
      ],
      fixed: [
        'Barra in alto: le etichette che compaiono passando sulle icone si leggono in tutti e due i temi. Sono chiare nel tema chiaro e scure in quello scuro, ognuna di un colore diverso; prima, nel tema chiaro, quelle dello zaino e di GitHub erano blu su fondo nero.',
      ],
    },
  },
  {
    v: '0.25.0',
    date: '1 dicembre 2026',
    notes: {
      content: [
        'Manuale dell’Archivista, capitolo 3: la lezione «Il valore che non c’è: NULL», che chiude il capitolo.',
        'Biblioteca dell’Apprendista: l’esercizio «Il registro della Lega Pokémon», assegnato dalla lezione su NULL. Un foglio di calcolo da trasformare in schema relazionale, che prepara il capitolo sulla normalizzazione.',
      ],
      fixed: [
        'Schemi logici: le chiavi esterne sono sottolineate con un tratteggio invece che inclinate. L’inclinazione si notava appena e faceva sovrapporre la chiave esterna all’attributo che la precede (si vedeva nelle lezioni «Le chiavi esterne» e «Il valore NULL»). Un attributo che è sia chiave primaria sia chiave esterna ha tutte e due le linee, continua sopra e tratteggiata sotto, e la lezione «Tradurre entità e associazioni in tabelle» lo spiega in un riquadro.',
        'Schemi logici: più relazioni di seguito stanno in un solo riquadro, una per riga, invece che in un riquadro ciascuna.',
      ],
      cleanup: [
        'Icone: tutte le icone del sito vengono dalla libreria RB Icons, disegnata per il progetto, al posto di Font Awesome.',
      ],
    },
  },
  {
    v: '0.24.0',
    date: '19 novembre 2026',
    feature: {
      title: 'Il quaderno e lo zaino',
      body: 'Nelle lezioni si può evidenziare il testo con quattro colori e scrivere note che compaiono nella colonna a destra, come i commenti di un documento condiviso. Lo zaino porta quaderno e note su un altro dispositivo, senza account.',
    },
    notes: {
      new: [
        'Evidenziatore: seleziona un passaggio di una lezione e scegli un colore. Le evidenziazioni restano nel browser e si ritrovano anche se la lezione viene riscritta.',
        'Note a margine: ogni evidenziazione può avere una nota, che compare nel pannello «Note» della colonna destra (su telefono, in un foglio che sale dal basso).',
        'Pagina «Quaderno»: tutte le annotazioni, per volume e lezione, con filtro per colore. Si possono scaricare in un file e reimportare.',
        'Zaino: una copia cifrata del quaderno, apribile da un altro dispositivo con un codice di quattro parole, da un link o da un QR. Senza il codice nessuno può leggerla, nemmeno chi gestisce il sito.',
        'Modalità temporanea: sul computer di qualcun altro, «Non è il mio computer» tiene tutto nella scheda e lo cancella alla chiusura.',
      ],
      improved: [
        'La privacy policy descrive i dati salvati nel browser e lo zaino.',
      ],
    },
  },
  {
    v: '0.22.0',
    date: '3 novembre 2026',
    notes: {
      content: [
        'Volume 4, Biblioteca dell’Apprendista: il primo esercizio del Manuale dell’Archivista, «Onda, le dirette in streaming». Dal testo di una piattaforma di dirette video si ricava il modello E/R completo, fino alle generalizzazioni. La lezione «Generalizzazioni» lo elenca fra gli esercizi assegnati.',
      ],
    },
  },
  {
    v: '0.21.1',
    date: '22 ottobre 2026',
    notes: {
      improved: [
        'Il libro ha un indirizzo suo: https://python.rainbowbits.cloud. I vecchi indirizzi rainbowbits.cloud/python-doesnt-byte portano alla stessa pagina in quello nuovo, anche dai link già condivisi.',
        'Il browser tiene i dati salvati separati per ogni indirizzo: chi aveva attivato un percorso lo ritrova riaprendo il link del percorso, oppure lo sceglie di nuovo dalla pagina Percorso.',
        'L’indirizzo email per scrivere al progetto è python@rainbowbits.cloud.',
      ],
    },
  },
  {
    v: '0.21.0',
    date: '22 ottobre 2026',
    notes: {
      new: [
        'Figure nelle lezioni: schemi che si costruiscono un passo alla volta, da guardare con «Avanti» o in riproduzione automatica. Le didascalie compaiono come sottotitoli e ogni passo resta sullo schermo abbastanza a lungo anche per chi legge lentamente; con «Riduci movimento» le figure non si animano.',
      ],
      content: [
        'Volume 3, Manuale dell’Archivista: 12 figure in otto lezioni, da «I dati che non stanno più nel programma» alle «Generalizzazioni».',
        'Nel Manuale dell’Archivista i rimandi ad altre lezioni sono diventati link, e l’introduzione elenca anche le lezioni del capitolo 2.',
      ],
      improved: [
        'Gli spoiler sono una nuvola di particelle che esplode dal punto in cui clicchi; con «Riduci movimento» il testo compare in dissolvenza.',
        'Quando uno spoiler chiede di eseguire prima il codice, il riquadro che lo spiega è più chiaro, con «Ok, eseguo» in evidenza e «Mostra comunque» a parte.',
        'Nei PyRunner e negli SQLRunner il pulsante «Esegui» citato nell’invito iniziale funziona davvero.',
        'Nella pagina per sostenere il progetto i traguardi sono a 30 €, 300 € e 500 €.',
      ],
      fixed: [
        'Gli indirizzi delle pagine con la barra finale, come quelli condivisi su Classroom, aprono subito la lezione invece di passare per un lampo di «pagina non trovata».',
        '«Modifica questa pagina» porta al file giusto su GitHub invece che a una pagina «Not found».',
        'Nella pagina per sostenere il progetto la × della finestra con il QR code non copre più il codice.',
        '«Spiegamelo facile» funziona anche con ChatGPT: l’assistente riceve una copia in testo semplice della lezione, che riesce a leggere.',
        'L’indice del sito per gli assistenti AI (llms.txt) elenca tutte le lezioni pubblicate, comprese quelle del Volume 3, e non cita più pagine in bozza; da ora si aggiorna da solo a ogni pubblicazione.',
        'Nel diagramma E/R della Coppa di Quidditch («Leggere un dominio») le linee in diagonale non si sovrappongono più e le cardinalità non finiscono sulle linee.',
      ],
    },
  },
  {
    v: '0.20.0',
    date: '19 ottobre 2026',
    notes: {
      content: [
        'Volume 3, Manuale dell’Archivista: il capitolo 2, «Modellare il dominio», si completa con sei lezioni: «Le associazioni», «Le cardinalità», «Identificare senza ambiguità: le chiavi», «Le associazioni molti a molti», «Generalizzazioni» e «Leggere un dominio e ricavarne il modello».',
      ],
      improved: [
        'Nei diagrammi E/R la cardinalità di una linea è facoltativa, così le lezioni che vengono prima delle cardinalità disegnano linee senza etichetta; sono ammesse anche cardinalità numeriche come (2,2).',
      ],
    },
  },
  {
    v: '0.19.0',
    date: '15 ottobre 2026',
    notes: {
      content: [
        'Volume 3, Manuale dell’Archivista: si apre il capitolo 2, «Modellare il dominio», con la lezione «Entità e attributi».',
      ],
      new: [
        'Diagrammi E/R disegnati a mano libera, in notazione italiana: rettangoli per le entità, rombi per le associazioni, cerchi per gli attributi.',
        'Pannello «Database»: nelle lezioni del Volume 3 le tabelle come le ha lasciate l’ultimo blocco eseguito, con le righe nuove, modificate e tolte evidenziate.',
      ],
      improved: [
        'Nella pagina Supporta il totale raccolto si legge all’italiana, con la virgola.',
      ],
    },
  },
  {
    v: '0.18.0',
    date: '13 ottobre 2026',
    notes: {
      content: [
        'Volume 3, Manuale dell’Archivista: la terza lezione, «Che cosa fa un DBMS al posto tuo», che chiude il capitolo 1.',
        'Le introduzioni dei quattro volumi: obiettivi con conoscenze, abilità e competenze, e come è costruito ogni volume, capitolo per capitolo.',
        'Volume 3: le prime due lezioni rilette, con più callout e qualche momento più leggero.',
      ],
      new: [
        'Pannello «Archivio»: nelle lezioni del Volume 3 i file su cui si lavora, come punti.json e studenti.json, restano consultabili accanto al testo e si aprono a tutto schermo per la LIM.',
        'Nello SQLRunner una query può restare nascosta, con il solo risultato in vista: il pulsante «Mostra la query» la rivela.',
        'Nell’introduzione di ogni volume di teoria, una barra mostra quante lezioni sono uscite su quelle previste.',
      ],
      improved: [
        'Nella barra laterale le lezioni del Volume 3 sono raggruppate per capitolo.',
        'Nei confronti fra codice giusto e sbagliato, icone disegnate al posto delle emoji ✅ e ❌.',
      ],
    },
  },
  {
    v: '0.17.1',
    date: '7 ottobre 2026',
    notes: {
      fixed: [
        'Nei percorsi IT, Liceo e ITS compare anche la prima lezione del Volume 3, «I dati che non stanno più nel programma».',
      ],
    },
  },
  {
    v: '0.17.0',
    date: '7 ottobre 2026',
    notes: {
      content: [
        'Volume 3, Manuale dell’Archivista: la seconda lezione, «La stessa informazione scritta due volte».',
      ],
      new: [
        'Esercizi verificati: nel PyRunner e nello SQLRunner un esercizio può controllare da solo la risposta dello studente.',
        'Le soluzioni e le risposte alle domande di previsione restano nascoste finché non esegui il codice.',
      ],
    },
  },
  {
    v: '0.16.0',
    date: '6 ottobre 2026',
    notes: {
      new: ['Prima versione pubblica del libro per gli studenti.'],
      content: [
        'Volume 3, Manuale dell’Archivista: la prima lezione, «I dati che non stanno più nel programma».',
      ],
      fixed: [
        'Nel PyRunner funzionano import random e import os, e random.seed() produce le stesse sequenze di Python.',
      ],
      improved: [
        'L’indirizzo del sito è ora https://rainbowbits.cloud, senza www.',
      ],
    },
  },
];
