/**
 * /zaino — la sincronizzazione cifrata del sito (piano
 * pm/piano-2026-11-quaderno.md, fase Q5). Lo zaino porta lo stato dello
 * studente (oggi il quaderno, poi i progressi di PyQuest) su ogni dispositivo,
 * senza account: il browser cifra tutto con una chiave derivata dal codice e
 * al servizio arriva solo un blocco illeggibile.
 *
 * Lo zaino è lo stesso di SQL Academy, e la pagina segue gli stessi gesti
 * della pagina Zaino del portale (`src/zaino/ZainoPage.tsx`):
 *
 * - Crea: tre passi (avviso, le quattro parole, la verifica in cui lo
 *   studente le riscrive); lo zaino nasce sul servizio solo dopo la verifica.
 *   «Cambia codice» usa gli stessi passi.
 * - Apri: quattro caselle con i suggerimenti dall'elenco delle parole, o una
 *   casella sola per i codici vecchi di 20 caratteri. Un link `#codice=…` le
 *   compila e toglie il frammento dall'indirizzo; aprire resta un gesto dello
 *   studente, così da poter spuntare «Non è il mio computer» (modalità
 *   temporanea: tutto in `sessionStorage`, sparisce con la scheda).
 * - Con lo zaino collegato: stato, contenuto, codice, cambio codice, uscita,
 *   cancellazione.
 * - Sempre: dove si usa lo zaino, che è uno solo per tutti i siti.
 *
 * Solo `src/lib/zaino/sincronizza.ts` parla con il servizio.
 */
import React, {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { InlineIcon } from '@site/src/components/Icon';
import QRCode from 'qrcode';

import { CampiCodice, ParoleCodice } from '@site/src/components/CodiceZaino';
import ZainoStato from '@site/src/components/ZainoStato';
import { useQuaderno } from '@site/src/lib/quaderno/archivio';
import { useArea } from '@site/src/lib/zaino/area';
import {
  formattaCodice,
  normalizzaCodice,
  nuovoCodice,
  pulisciParola,
  zainoSupportato,
} from '@site/src/lib/zaino/cifra';
import {
  CodiceGiaUsato,
  MAX_BLOB,
  apri,
  cambiaCodice,
  cancella,
  crea,
  esci,
  useCodiceZaino,
  useStatoZaino,
  type EsitoApri,
  type EsitoCambia,
} from '@site/src/lib/zaino/sincronizza';

import styles from './zaino.module.css';

type Messaggio = { tipo: 'ok' | 'errore'; testo: string } | null;

/** La pagina dello zaino in SQL Academy. */
const SQL_ACADEMY = 'https://sql.rainbowbits.cloud/';

const TESTI_APRI: Record<Exclude<EsitoApri, 'aperto'>, string> = {
  'non-supportato':
    'Questo browser non sa aprire lo zaino: serve una connessione https.',
  'gia-collegato': 'Questo browser ha già uno zaino aperto.',
  'codice-non-valido':
    'Il codice non è scritto bene: sono quattro parole, separate da spazi o trattini. Di ogni parola bastano le prime quattro lettere. I codici degli zaini più vecchi sono invece 20 caratteri, fra lettere e numeri.',
  inesistente:
    'Non trovo nessuno zaino con questo codice. Controlla di averlo scritto giusto.',
  offline: 'Non riesco a raggiungere il servizio: controlla la rete.',
  servizio: 'Il servizio dello zaino non risponde. Riprova fra un po’.',
  illeggibile: 'Lo zaino c’è, ma questo codice non lo apre.',
  aggiorna:
    'Questo zaino l’ha scritto una versione più recente del sito: ricarica la pagina e riprova.',
};

const TESTI_CAMBIA: Record<
  Extract<EsitoCambia, { ok: false }>['motivo'],
  string
> = {
  'non-collegato': 'Questo browser non ha uno zaino aperto.',
  'non-sincronizzato':
    'Prima di cambiare il codice le note devono essere tutte nello zaino: aspetta la sincronizzazione e riprova.',
  pieno:
    'Lo zaino è pieno: scarica il quaderno e cancella le annotazioni vecchie.',
  servizio: 'Il servizio dello zaino non risponde. Riprova fra un po’.',
  offline: 'Non riesco a raggiungere il servizio: controlla la rete.',
  'gia-usato':
    'Queste parole erano già in uso. Salva il nuovo codice qui sotto e usa quello.',
};

const PAROLE_VUOTE = ['', '', '', ''];

function plurale(n: number, uno: string, molte: string): string {
  return n === 1 ? uno : molte;
}

function chilobyte(byte: number): string {
  return `${(byte / 1024).toLocaleString('it-IT', { maximumFractionDigits: 1 })} KB`;
}

async function copia(testo: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(testo);
      return true;
    }
    const { default: copy } = await import('copy-text-to-clipboard');
    return copy(testo);
  } catch {
    return false;
  }
}

/* ─────────────── Codice, link e QR ─────────────── */

/**
 * Le parole con la copia negli appunti. Con `conLink` (zaino già collegato)
 * anche il link che apre questa pagina con il codice scritto, e il suo QR.
 */
function BloccoCodice({
  codice,
  conLink = false,
  larghe = false,
}: {
  codice: string;
  conLink?: boolean;
  larghe?: boolean;
}): ReactNode {
  const percorso = useBaseUrl('/zaino/');
  // La pagina si disegna solo nel browser: `window` c'è.
  const link = conLink
    ? `${window.location.origin}${percorso}#codice=${codice}`
    : '';
  const [svg, setSvg] = useState<string | null>(null);
  const [copiato, setCopiato] = useState<'codice' | 'link' | 'no' | null>(null);

  useEffect(() => {
    if (!link) return undefined;
    let vivo = true;
    QRCode.toString(link, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
    }).then((s) => {
      if (vivo) setSvg(s);
    });
    return () => {
      vivo = false;
    };
  }, [link]);

  const copiaCosa = async (cosa: 'codice' | 'link') => {
    const ok = await copia(cosa === 'codice' ? formattaCodice(codice) : link);
    setCopiato(ok ? cosa : 'no');
  };

  return (
    <div className={styles.blocco} data-zaino-blocco="">
      <ParoleCodice codice={codice} larghe={larghe} />
      <div className={styles.azioni}>
        <button
          type="button"
          className={styles.bottone}
          data-azione="copia-codice"
          onClick={() => copiaCosa('codice')}
        >
          <InlineIcon icon="copy" aria-hidden="true" />
          Copia il codice
        </button>
        {conLink && (
          <button
            type="button"
            className={styles.bottone}
            data-azione="copia-link"
            onClick={() => copiaCosa('link')}
          >
            <InlineIcon icon="copy" aria-hidden="true" />
            Copia il link
          </button>
        )}
      </div>
      <p className={styles.messaggio} role="status">
        {copiato === 'codice' && 'Codice copiato.'}
        {copiato === 'link' && 'Link copiato.'}
        {copiato === 'no' &&
          'Non sono riuscito a copiare. Seleziona il codice e copialo.'}
      </p>
      {conLink && (
        <>
          <p className={styles.spiega}>
            Il link apre questa pagina con il codice già scritto. Il QR porta lo
            zaino dal computer al telefono: inquadralo con la fotocamera.
          </p>
          {svg && (
            <div
              className={styles.qr}
              data-zaino-qr=""
              role="img"
              aria-label="QR code del link allo zaino"
              // SVG generato in locale dalla libreria qrcode sul link dello zaino.
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ─────────────── Creazione e cambio codice ─────────────── */

type Flusso = 'crea' | 'cambia';

/**
 * I tre passi con cui nasce un codice: avviso, le quattro parole, la verifica.
 * Il servizio riceve il codice solo dopo che lo studente l'ha riscritto.
 */
function PassiCodice({
  flusso,
  onFine,
  onAnnulla,
}: {
  flusso: Flusso;
  onFine: () => void;
  onAnnulla: () => void;
}): ReactNode {
  const [passo, setPasso] = useState(1);
  const [capito, setCapito] = useState(false);
  const [codice, setCodice] = useState('');
  const [parole, setParole] = useState(PAROLE_VUOTE);
  const [errata, setErrata] = useState<number | null>(null);
  const [errore, setErrore] = useState('');
  const [occupato, setOccupato] = useState(false);
  const [vecchioCancellato, setVecchioCancellato] = useState(true);
  const crea_ = flusso === 'crea';

  useEffect(() => {
    // A ogni passo il fuoco va sul titolo, che lo annuncia.
    document.getElementById('zaino-passo')?.focus();
  }, [passo]);

  function mostra() {
    if (!capito) return;
    if (!codice) setCodice(nuovoCodice());
    setPasso(2);
  }

  /** Le parole erano già in uso: se ne estraggono altre da salvare. */
  function ricomincia() {
    setCodice(nuovoCodice());
    setParole(PAROLE_VUOTE);
    setErrore(TESTI_CAMBIA['gia-usato']);
    setPasso(2);
  }

  async function invia(e: FormEvent) {
    e.preventDefault();
    if (occupato) return;
    const attese = codice.split('-');
    const diversa = parole.findIndex(
      (parola, i) =>
        pulisciParola(parola.trim()).slice(0, 4) !== attese[i].slice(0, 4),
    );
    setErrore('');
    setErrata(diversa < 0 ? null : diversa);
    if (diversa >= 0) return;

    setOccupato(true);
    try {
      if (crea_) {
        await crea(codice);
      } else {
        const esito = await cambiaCodice(codice);
        if ('motivo' in esito) {
          if (esito.motivo === 'gia-usato') ricomincia();
          else setErrore(TESTI_CAMBIA[esito.motivo]);
          return;
        }
        setVecchioCancellato(esito.vecchioCancellato);
      }
      setCodice('');
      setParole(PAROLE_VUOTE);
      setPasso(4);
    } catch (err) {
      if (err instanceof CodiceGiaUsato) ricomincia();
      else
        setErrore('Non sono riuscito a creare lo zaino. Riprova fra un po’.');
    } finally {
      setOccupato(false);
    }
  }

  const titoli = crea_
    ? [
        'Prima di cominciare',
        'Le tue quattro parole',
        'Riscrivile qui',
        'Il tuo zaino è pronto',
      ]
    : [
        'Prima di cambiare il codice',
        'Le tue quattro parole nuove',
        'Riscrivile qui',
        'Il codice è cambiato',
      ];

  const annulla = (
    <button type="button" className={styles.bottone} onClick={onAnnulla}>
      Annulla
    </button>
  );

  return (
    <section
      className={clsx(styles.scheda, styles.passi)}
      aria-labelledby="zaino-passo"
      data-zaino-passo={passo}
    >
      {passo < 4 && (
        <>
          <div className={styles.segmenti} aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span key={n} data-raggiunto={n <= passo} />
            ))}
          </div>
          <p className={styles.spiegaPiccola}>Passo {passo} di 3</p>
        </>
      )}
      {passo === 4 && (
        <InlineIcon icon="circle-check" className={styles.pronto} />
      )}
      <Heading
        as="h2"
        className={styles.titoletto}
        id="zaino-passo"
        tabIndex={-1}
      >
        {titoli[passo - 1]}
      </Heading>
      {errore && (
        <p className={clsx(styles.messaggio, styles.errore)} role="alert">
          {errore}
        </p>
      )}

      {passo === 1 && (
        <>
          {!crea_ && (
            <p className={styles.spiega}>
              Il sito crea uno zaino nuovo con le stesse note e cancella quello
              vecchio. Il codice vecchio smette di funzionare ovunque, anche in
              SQL Academy.
            </p>
          )}
          <p className={styles.spiega}>
            Le quattro parole sono l’unica chiave dello zaino. Copiale
            nell’ordine in cui le vedi e tieni una seconda copia in un posto
            sicuro.
          </p>
          <p className={styles.spiega}>
            Potrai rivederle su un dispositivo dove lo zaino è ancora aperto. Se
            perdi tutte le copie e lo zaino è chiuso ovunque, perdi l’accesso:
            nemmeno chi gestisce il sito può aprirlo.
          </p>
          <label className={styles.casella}>
            <input
              type="checkbox"
              data-zaino-capito=""
              checked={capito}
              onChange={(e) => setCapito(e.target.checked)}
            />
            <span>Ho capito, salvo le parole prima di andare avanti</span>
          </label>
          <div className={clsx(styles.azioni, styles.spazioSopra)}>
            <button
              type="button"
              className={clsx(styles.bottone, styles.primario)}
              data-azione="mostra-parole"
              disabled={!capito}
              onClick={mostra}
            >
              Mostra le parole
            </button>
            {annulla}
          </div>
        </>
      )}

      {passo === 2 && (
        <>
          <p className={styles.spiega}>
            Salva le parole con il loro numero. Ti serviranno nello stesso
            ordine.
          </p>
          <BloccoCodice codice={codice} larghe />
          <div className={styles.azioni}>
            <button
              type="button"
              className={clsx(styles.bottone, styles.primario)}
              data-azione="salvate"
              onClick={() => {
                setErrore('');
                setPasso(3);
              }}
            >
              Le ho salvate
            </button>
            <button
              type="button"
              className={styles.bottone}
              onClick={() => {
                setErrore('');
                setPasso(1);
              }}
            >
              Indietro
            </button>
            {annulla}
          </div>
        </>
      )}

      {passo === 3 && (
        <form className={styles.modulo} onSubmit={invia}>
          <p className={styles.spiega}>
            Prendi la tua copia e scrivi le parole in ordine. Bastano le prime
            quattro lettere di ciascuna.
          </p>
          <fieldset className={styles.gruppo} disabled={occupato}>
            <legend className={styles.nascosto}>Conferma il codice</legend>
            <CampiCodice
              parole={parole}
              errore={errata}
              onChange={(nuove) => {
                setParole(nuove);
                setErrata(null);
              }}
            />
            {errata !== null && (
              <p
                id="zaino-parola-errata"
                className={clsx(styles.messaggio, styles.errore)}
                role="alert"
              >
                La parola {errata + 1} non è quella giusta. Controlla la tua
                copia.
              </p>
            )}
            <div className={clsx(styles.azioni, styles.spazioSopra)}>
              <button
                type="submit"
                className={clsx(styles.bottone, styles.primario)}
                data-azione={crea_ ? 'crea' : 'conferma-cambia'}
              >
                {occupato
                  ? crea_
                    ? 'Creo lo zaino…'
                    : 'Cambio il codice…'
                  : crea_
                    ? 'Crea lo zaino'
                    : 'Cambia codice'}
              </button>
              <button
                type="button"
                className={styles.bottone}
                onClick={() => {
                  setErrore('');
                  setErrata(null);
                  setPasso(2);
                }}
              >
                Rivedi le parole
              </button>
              {annulla}
            </div>
          </fieldset>
        </form>
      )}

      {passo === 4 && (
        <>
          {crea_ ? (
            <p className={styles.spiega}>
              Lo zaino contiene le note che avevi in questo browser. Usa le
              quattro parole per ritrovarle su un altro dispositivo, o per
              aprire lo stesso zaino in SQL Academy.
            </p>
          ) : (
            <p className={styles.spiega} data-zaino-cambiato="">
              {vecchioCancellato
                ? 'Il codice vecchio non apre più niente.'
                : 'Lo zaino vecchio non sono riuscito a cancellarlo: il suo codice è ancora valido. Cancellalo più tardi da «Cancella lo zaino» con il codice vecchio.'}{' '}
              Sugli altri dispositivi e in SQL Academy riapri lo zaino con le
              parole nuove.
            </p>
          )}
          <div className={styles.azioni}>
            <button
              type="button"
              className={clsx(styles.bottone, styles.primario)}
              data-azione="vai-allo-zaino"
              onClick={onFine}
            >
              {crea_ ? 'Vai allo zaino' : 'Torna allo zaino'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/* ─────────────── Zaino scollegato ─────────────── */

/** Il codice di un link `#codice=…`; '' se non c'è. */
function codiceDaLink(): string {
  if (typeof window === 'undefined') return '';
  const m = /[#&]codice=([^&]+)/.exec(window.location.hash);
  if (!m) return '';
  let letto = m[1];
  try {
    letto = decodeURIComponent(letto);
  } catch {
    /* resta com'è */
  }
  return normalizzaCodice(letto) ?? letto;
}

function Apri({ daLink }: { daLink: string }): ReactNode {
  // Un link con un codice vecchio (senza trattini) apre la casella sola.
  const [vecchio, setVecchio] = useState(
    daLink !== '' && !daLink.includes('-'),
  );
  const [parole, setParole] = useState(() =>
    daLink.includes('-') ? daLink.split('-') : PAROLE_VUOTE,
  );
  const [scritto, setScritto] = useState(() =>
    daLink.includes('-') ? '' : daLink,
  );
  const [temporaneo, setTemporaneo] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState('');
  const modulo = useRef<HTMLFormElement>(null);
  const pronto = vecchio
    ? scritto.trim() !== ''
    : parole.every((p) => p.trim());

  const invia = async (e: FormEvent) => {
    e.preventDefault();
    if (occupato || !pronto) return;
    setOccupato(true);
    setErrore('');
    try {
      const esito = await apri(
        vecchio ? scritto : parole.map((p) => p.trim()).join('-'),
        { temporaneo },
      );
      if (esito !== 'aperto') {
        const controllaOrdine =
          !vecchio && (esito === 'inesistente' || esito === 'illeggibile');
        setErrore(
          controllaOrdine
            ? 'Non trovo uno zaino con queste parole. Controlla come le hai scritte e in che ordine.'
            : TESTI_APRI[esito],
        );
      }
    } finally {
      setOccupato(false);
    }
  };

  return (
    <section className={styles.scheda} aria-labelledby="zaino-apri">
      <Heading as="h2" className={styles.titoletto} id="zaino-apri">
        Apri il tuo zaino
      </Heading>
      {vecchio ? (
        <p className={styles.spiega}>
          Scrivi il codice di 20 caratteri del tuo zaino.
        </p>
      ) : (
        <p className={styles.spiega}>
          Scrivi una parola per casella, <strong>nell’ordine del codice</strong>
          . Bastano le prime quattro lettere. Puoi anche incollare il codice
          intero in una casella.
        </p>
      )}
      <form ref={modulo} onSubmit={invia} className={styles.modulo}>
        <fieldset className={styles.gruppo} disabled={occupato}>
          <legend className={styles.nascosto}>
            Apri lo zaino con il tuo codice
          </legend>
          {vecchio ? (
            <div className={styles.modulo}>
              <label className={styles.etichetta} htmlFor="zaino-codice">
                Codice dello zaino
              </label>
              <input
                id="zaino-codice"
                type="text"
                className={clsx(styles.input, styles.inputCodice)}
                data-zaino-input=""
                value={scritto}
                onChange={(e) => setScritto(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                translate="no"
              />
            </div>
          ) : (
            <CampiCodice parole={parole} onChange={setParole} />
          )}
          <button
            type="button"
            className={styles.cambiaModulo}
            data-azione="cambia-modulo"
            onClick={() => {
              setVecchio(!vecchio);
              setErrore('');
              // Dopo lo scambio, il fuoco va sul primo campo del nuovo modulo.
              requestAnimationFrame(() =>
                modulo.current?.querySelector('input')?.focus(),
              );
            }}
          >
            {vecchio
              ? 'Usa il codice di quattro parole'
              : 'Hai un codice di 20 caratteri? Usa una casella sola'}
          </button>
          {errore && (
            <p
              className={clsx(styles.messaggio, styles.errore)}
              role="alert"
              data-zaino-messaggio=""
            >
              {errore}
            </p>
          )}
          <label className={styles.casella}>
            <input
              type="checkbox"
              data-zaino-temporaneo=""
              checked={temporaneo}
              onChange={(e) => setTemporaneo(e.target.checked)}
            />
            <span>
              Non è il mio computer
              <span className={styles.spiegaPiccola}>
                Lo zaino resta aperto solo in questa scheda e sparisce quando la
                chiudi. Le note già salvate in questo browser non si toccano.
              </span>
            </span>
          </label>
          <div className={clsx(styles.azioni, styles.spazioSopra)}>
            <button
              type="submit"
              className={clsx(styles.bottone, styles.primario)}
              data-azione="apri"
              disabled={!pronto}
            >
              <InlineIcon icon="backpack" aria-hidden="true" />
              {occupato ? 'Apro lo zaino…' : 'Apri lo zaino'}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function Invito({ onCrea }: { onCrea: () => void }): ReactNode {
  return (
    <section className={styles.scheda} aria-labelledby="zaino-crea">
      <Heading as="h2" className={styles.titoletto} id="zaino-crea">
        Non hai ancora uno zaino?
      </Heading>
      <p className={styles.spiega}>
        Crea uno zaino per le note che hai già in questo browser. Ti servirà una
        copia delle quattro parole del codice.
      </p>
      <p className={styles.spiega}>
        Se ne hai già creato uno in SQL Academy, non crearne un altro: aprilo
        qui con le stesse parole.
      </p>
      <div className={styles.azioni}>
        <button
          type="button"
          className={styles.bottone}
          data-azione="inizia-crea"
          onClick={onCrea}
        >
          Crea uno zaino
        </button>
      </div>
    </section>
  );
}

function Effetti(): ReactNode {
  return (
    <section className={styles.scheda} aria-labelledby="zaino-effetti">
      <Heading as="h2" className={styles.titoletto} id="zaino-effetti">
        Che cosa succede alle tue note
      </Heading>
      <dl className={styles.effetti}>
        <dt>Apri lo zaino</dt>
        <dd>Le note di questo browser si uniscono a quelle dello zaino.</dd>
        <dt>Crea lo zaino</dt>
        <dd>Le note di questo browser entrano nello zaino nuovo.</dd>
        <dt>Non è il mio computer</dt>
        <dd>
          Quando chiudi la scheda, le note dello zaino spariscono da qui e
          restano nello zaino.
        </dd>
        <dt>Esci dallo zaino</dt>
        <dd>
          Codice e note spariscono da questo browser. Nello zaino restano.
        </dd>
      </dl>
    </section>
  );
}

/* ─────────────── Uno zaino per tutti i siti ─────────────── */

function DoveSiUsa(): ReactNode {
  return (
    <section
      className={styles.scheda}
      aria-labelledby="zaino-dove"
      data-zaino-dove=""
    >
      <Heading as="h2" className={styles.titoletto} id="zaino-dove">
        Uno zaino per tutti i siti
      </Heading>
      <p className={styles.spiega}>
        Lo zaino è uno solo: le stesse quattro parole lo aprono in tutti i siti
        Rainbow Bits che lo usano, e ogni sito ci tiene la sua parte.
      </p>
      <ul className={styles.siti}>
        <li>
          <strong>
            <cite>Python Doesn’t Byte</cite>
          </strong>
          , questo libro: il <Link to="/quaderno">quaderno</Link>, cioè le
          evidenziazioni e le note delle lezioni.
        </li>
        <li>
          <strong>
            <Link href={`${SQL_ACADEMY}#/zaino`}>SQL Academy</Link>
          </strong>
          : i progressi nei mondi, cioè esercizi risolti, punti, suggerimenti
          aperti e l’ultima query di ogni esercizio.
        </li>
      </ul>
      <p className={styles.spiegaPiccola}>
        Ogni sito ricorda per conto suo se lo zaino è aperto: aprilo una volta
        in ciascun sito, ed esci da ciascuno quando lasci un computer non tuo.
        Il codice si cambia e lo zaino si cancella da questa pagina, e la
        modifica vale per tutti i siti.
      </p>
    </section>
  );
}

/* ─────────────── Zaino collegato ─────────────── */

function Contenuto(): ReactNode {
  const stato = useStatoZaino();
  const q = useQuaderno();
  const vive = q.annotazioni.filter((a) => !a.cancellata).length;
  const usato = stato.byte;
  const perCento = usato === null ? 0 : Math.min(100, (usato / MAX_BLOB) * 100);

  return (
    <section className={styles.scheda} aria-labelledby="zaino-dentro">
      <Heading as="h2" className={styles.titoletto} id="zaino-dentro">
        Che cosa c’è nello zaino
      </Heading>
      <ul className={styles.righe} data-zaino-contenuto="">
        <li>
          Quaderno: {vive} {plurale(vive, 'annotazione', 'annotazioni')}
        </li>
      </ul>
      <p className={styles.spiegaPiccola}>
        Se hai aperto lo zaino anche in SQL Academy, contiene pure i progressi
        degli esercizi: li vedi nella pagina Zaino del portale.
      </p>
      {usato !== null && (
        <>
          <div
            className={clsx(styles.misura, styles.spazioSopra)}
            role="meter"
            aria-label="Spazio usato nello zaino"
            aria-valuemin={0}
            aria-valuemax={MAX_BLOB}
            aria-valuenow={usato}
          >
            <span
              className={clsx(
                styles.riempi,
                perCento > 85 && styles.quasiPieno,
              )}
              style={{ width: `${perCento}%` }}
            />
          </div>
          <p className={styles.spiegaPiccola} data-zaino-spazio="">
            {chilobyte(usato)} usati su {chilobyte(MAX_BLOB)}.
          </p>
        </>
      )}
    </section>
  );
}

function Collegato({
  codice,
  temporanea,
  onCambia,
}: {
  codice: string;
  temporanea: boolean;
  onCambia: () => void;
}): ReactNode {
  const stato = useStatoZaino();
  const [mostra, setMostra] = useState(false);
  const [confermaCosa, setConfermaCosa] = useState<'esci' | 'cancella' | null>(
    null,
  );
  const [occupato, setOccupato] = useState(false);
  const [messaggio, setMessaggio] = useState<Messaggio>(null);

  const salvo = stato.fase === 'sincronizzato' && !stato.inSospeso;

  const faiEsci = async () => {
    setOccupato(true);
    await esci();
    setOccupato(false);
  };

  const faiCancella = async () => {
    setOccupato(true);
    const fatto = await cancella();
    setOccupato(false);
    setConfermaCosa(null);
    if (!fatto)
      setMessaggio({
        tipo: 'errore',
        testo: 'Non sono riuscito a cancellare lo zaino: riprova fra un po’.',
      });
  };

  return (
    <>
      <section className={styles.scheda} aria-labelledby="zaino-stato">
        <Heading as="h2" className={styles.titoletto} id="zaino-stato">
          {temporanea ? 'Zaino aperto in questa scheda' : 'Zaino collegato'}
        </Heading>
        {temporanea && (
          <p className={styles.spiega}>
            Computer non tuo: il codice non è salvato in questo browser e le
            note spariscono con la scheda. Per riaprire lo zaino ti serve il
            codice.
          </p>
        )}
        <div className={styles.stato}>
          <ZainoStato />
        </div>
      </section>

      <Contenuto />

      {!temporanea && (
        <section className={styles.scheda} aria-labelledby="zaino-mostra">
          <Heading as="h2" className={styles.titoletto} id="zaino-mostra">
            Il codice
          </Heading>
          <p className={styles.spiega}>
            Ti serve per aprire lo zaino su un altro dispositivo o in SQL
            Academy. Mostralo solo quando nessuno guarda lo schermo.
          </p>
          <div className={styles.azioni}>
            <button
              type="button"
              className={styles.bottone}
              data-azione="mostra-codice"
              aria-expanded={mostra}
              onClick={() => setMostra((m) => !m)}
            >
              <InlineIcon
                icon={mostra ? 'eye-slash' : 'eye'}
                aria-hidden="true"
              />
              {mostra ? 'Nascondi il codice' : 'Mostra il codice'}
            </button>
          </div>
          {mostra && <BloccoCodice codice={codice} conLink />}
        </section>
      )}

      <section className={styles.scheda} aria-labelledby="zaino-gestisci">
        <Heading as="h2" className={styles.titoletto} id="zaino-gestisci">
          Gestisci lo zaino
        </Heading>

        <div className={styles.gestione}>
          <div>
            <p className={styles.nomeAzione}>Cambia codice</p>
            <p className={styles.spiega}>
              Se il codice è finito a qualcuno che non deve averlo, cambialo: il
              sito crea uno zaino nuovo con le stesse note e cancella quello
              vecchio. Il codice nuovo è di quattro parole, anche se quello
              vecchio era di 20 caratteri. Sugli altri dispositivi e in SQL
              Academy riapri lo zaino con il codice nuovo.
            </p>
            <div className={styles.azioni}>
              <button
                type="button"
                className={styles.bottone}
                data-azione="cambia"
                onClick={onCambia}
              >
                <InlineIcon icon="key" aria-hidden="true" />
                Cambia codice
              </button>
            </div>
          </div>

          <div>
            <p className={styles.nomeAzione}>Esci dallo zaino</p>
            <p className={styles.spiega}>
              Toglie da questo browser il codice e le note. Lo zaino resta com’è
              e lo riapri con il codice.
            </p>
            {confermaCosa === 'esci' ? (
              <div
                className={styles.conferma}
                role="alertdialog"
                aria-label="Conferma"
              >
                <p>
                  {salvo
                    ? 'Esco dallo zaino e tolgo le note da questo browser?'
                    : 'Alcune modifiche non sono ancora nello zaino: uscendo ora le perdi. Esco lo stesso?'}
                </p>
                <div className={styles.azioni}>
                  <button
                    type="button"
                    className={clsx(styles.bottone, styles.pericolo)}
                    data-azione="conferma-esci"
                    onClick={faiEsci}
                    disabled={occupato}
                  >
                    Esci
                  </button>
                  <button
                    type="button"
                    className={styles.bottone}
                    onClick={() => setConfermaCosa(null)}
                  >
                    Annulla
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.azioni}>
                <button
                  type="button"
                  className={styles.bottone}
                  data-azione="esci"
                  onClick={() => setConfermaCosa('esci')}
                >
                  <InlineIcon icon="right-from-bracket" aria-hidden="true" />
                  Esci dallo zaino
                </button>
              </div>
            )}
          </div>

          <div>
            <p className={styles.nomeAzione}>Cancella lo zaino</p>
            <p className={styles.spiega}>
              Cancella lo zaino dal servizio, per sempre: gli altri dispositivi
              e SQL Academy non lo troveranno più.{' '}
              {temporanea
                ? 'Su questo computer le note spariscono insieme allo zaino: scarica prima il quaderno.'
                : 'Su questo browser le note restano.'}
            </p>
            {confermaCosa === 'cancella' ? (
              <div
                className={styles.conferma}
                role="alertdialog"
                aria-label="Conferma"
              >
                <p>
                  Cancello lo zaino dal servizio? Non si può annullare.
                  {temporanea && ' Le note di questa scheda spariranno.'}
                </p>
                <div className={styles.azioni}>
                  <button
                    type="button"
                    className={clsx(styles.bottone, styles.pericolo)}
                    data-azione="conferma-cancella-zaino"
                    onClick={faiCancella}
                    disabled={occupato}
                  >
                    <InlineIcon icon="trash-can" aria-hidden="true" />
                    Cancella lo zaino
                  </button>
                  <button
                    type="button"
                    className={styles.bottone}
                    onClick={() => setConfermaCosa(null)}
                  >
                    Annulla
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.azioni}>
                <button
                  type="button"
                  className={clsx(styles.bottone, styles.pericolo)}
                  data-azione="cancella-zaino"
                  onClick={() => setConfermaCosa('cancella')}
                >
                  <InlineIcon icon="trash-can" aria-hidden="true" />
                  Cancella lo zaino
                </button>
              </div>
            )}
          </div>
        </div>
        <p
          className={clsx(
            styles.messaggio,
            messaggio?.tipo === 'errore' && styles.errore,
          )}
          role="status"
          data-zaino-messaggio=""
        >
          {messaggio?.testo ?? ''}
        </p>
      </section>
    </>
  );
}

/* ─────────────── Pagina ─────────────── */

function Corpo(): ReactNode {
  const browser = useIsBrowser();
  const area = useArea();
  const codice = useCodiceZaino();
  const [daLink] = useState(codiceDaLink);
  // La creazione e il cambio codice restano a schermo anche quando lo zaino
  // si collega, finché lo studente non torna allo zaino.
  const [flusso, setFlusso] = useState<Flusso | null>(null);

  // Il frammento `#codice=…` non deve restare nell'indirizzo.
  useEffect(() => {
    if (/[#&]codice=/.test(window.location.hash))
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
  }, []);

  if (!browser) return null;

  if (!zainoSupportato()) {
    return (
      <p className={styles.avviso} data-zaino-non-supportato="">
        Lo zaino funziona solo su una connessione https, o su localhost: da
        questo indirizzo il browser non lascia cifrare. Intanto puoi scaricare
        il quaderno da <Link to="/quaderno">/quaderno</Link> e tenerlo da parte.
      </p>
    );
  }

  if (flusso) {
    return (
      <PassiCodice
        key={flusso}
        flusso={flusso}
        onFine={() => setFlusso(null)}
        onAnnulla={() => setFlusso(null)}
      />
    );
  }

  return (
    <>
      {codice ? (
        <Collegato
          key={codice}
          codice={codice}
          temporanea={area === 'session'}
          onCambia={() => setFlusso('cambia')}
        />
      ) : (
        <>
          <div className={styles.due}>
            <Apri daLink={daLink} />
            <Invito onCrea={() => setFlusso('crea')} />
          </div>
          <Effetti />
        </>
      )}
      <DoveSiUsa />
    </>
  );
}

export default function PaginaZaino(): ReactNode {
  return (
    <Layout
      title="Zaino"
      description="Porta il tuo quaderno su ogni dispositivo, senza account."
    >
      <Head>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className={styles.pagina}>
        <Heading as="h1" className={styles.titolo}>
          <InlineIcon icon="backpack" className={styles.icona} />
          Il tuo zaino
        </Heading>
        <p className={styles.intro}>
          Lo zaino porta le tue note su ogni dispositivo che usi, senza account,
          ed è lo stesso zaino di SQL Academy. Prima di partire dal browser il
          contenuto viene cifrato con una chiave ricavata dal tuo codice: il
          servizio conserva un blocco illeggibile, che si apre solo con quel
          codice. Intanto le note restano anche{' '}
          <Link to="/quaderno">nel tuo quaderno</Link>, che puoi sempre
          scaricare.
        </p>
        <Corpo />
      </main>
    </Layout>
  );
}
