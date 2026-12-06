/**
 * Il codice dello zaino a quattro parole, come in SQL Academy
 * (`src/zaino/CampiCodice.tsx` e `BloccoCodice.tsx` del portale): lo zaino è
 * lo stesso, e lo studente deve trovare gli stessi gesti nei due siti.
 *
 * - `CampiCodice`: quattro caselle in ordine, con suggerimenti dall'elenco
 *   delle parole; incollare il codice intero in una casella lo distribuisce.
 * - `ParoleCodice`: le quattro parole numerate, o il codice vecchio di 20
 *   caratteri in gruppi di quattro.
 */
import React, { useId, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';

import {
  formattaCodice,
  normalizzaCodice,
  pulisciParola,
} from '@site/src/lib/zaino/cifra';
import { PAROLE } from '@site/src/lib/zaino/parole';

import styles from './styles.module.css';

const ORDINALI = ['Prima', 'Seconda', 'Terza', 'Quarta'];

/** Le caselle condivise dai moduli di apertura, creazione e cambio codice. */
export function CampiCodice({
  parole,
  onChange,
  errore,
}: {
  parole: string[];
  onChange: (parole: string[]) => void;
  /** La casella con la parola sbagliata, nella verifica del codice. */
  errore?: number | null;
}): ReactNode {
  const id = useId();
  const campi = useRef<(HTMLInputElement | null)[]>([]);
  const [fuoco, setFuoco] = useState<number | null>(null);
  const [scelta, setScelta] = useState(-1);
  const prefisso = fuoco === null ? '' : pulisciParola(parole[fuoco]);
  const proposte =
    prefisso.length >= 2
      ? PAROLE.filter((p) => p.startsWith(prefisso)).slice(0, 6)
      : [];

  function scrivi(i: number, parola: string) {
    onChange(
      parole.map((attuale, indice) => (indice === i ? parola : attuale)),
    );
    setScelta(-1);
  }

  function avanti(i: number) {
    setFuoco(null);
    campi.current[i + 1]?.focus();
  }

  function accetta(i: number, parola: string) {
    scrivi(i, parola);
    avanti(i);
  }

  return (
    <fieldset className={styles.parole} data-zaino-parole="">
      <legend className={styles.nascosto}>
        Codice dello zaino, quattro parole in ordine
      </legend>
      <div className={styles.griglia}>
        {parole.map((parola, i) => {
          const aperto = fuoco === i && proposte.length > 0;
          const lista = `${id}-parola-${i}`;
          return (
            <div
              className={clsx(styles.parola, errore === i && styles.errata)}
              key={ORDINALI[i]}
            >
              <label className={styles.etichetta} htmlFor={lista}>
                <span className={styles.numero} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={styles.ordinale} aria-hidden="true">
                  {ORDINALI[i].toLowerCase()}
                </span>
                <span className={styles.nascosto}>{ORDINALI[i]} parola</span>
              </label>
              <input
                id={lista}
                ref={(campo) => {
                  campi.current[i] = campo;
                }}
                className={styles.input}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={aperto}
                aria-controls={aperto ? `${lista}-lista` : undefined}
                aria-activedescendant={
                  aperto && scelta >= 0
                    ? `${lista}-opzione-${scelta}`
                    : undefined
                }
                aria-invalid={errore === i || undefined}
                aria-describedby={
                  errore === i ? 'zaino-parola-errata' : undefined
                }
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                translate="no"
                value={parola}
                onFocus={() => {
                  setFuoco(i);
                  setScelta(-1);
                }}
                onBlur={() => setFuoco(null)}
                onChange={(e) => {
                  scrivi(i, e.target.value);
                  setFuoco(i);
                }}
                onPaste={(e) => {
                  const testo = e.clipboardData.getData('text').trim();
                  const pezzi = testo.split(/[\s-]+/);
                  const codice =
                    pezzi.length === 4
                      ? pezzi
                      : normalizzaCodice(testo)?.split('-');
                  if (codice?.length !== 4) return;
                  e.preventDefault();
                  onChange(codice);
                  setFuoco(null);
                  campi.current[3]?.focus();
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  const { key, shiftKey } = e;
                  if (key === 'Escape' && aperto) {
                    e.preventDefault();
                    setFuoco(null);
                  } else if (key === 'ArrowDown' || key === 'ArrowUp') {
                    if (!aperto) {
                      setFuoco(i);
                      return;
                    }
                    e.preventDefault();
                    setScelta((s) =>
                      key === 'ArrowDown'
                        ? (s + 1) % proposte.length
                        : s <= 0
                          ? proposte.length - 1
                          : s - 1,
                    );
                  } else if (
                    aperto &&
                    scelta >= 0 &&
                    (key === 'Enter' || (key === 'Tab' && !shiftKey))
                  ) {
                    // Nell'ultima casella Tab accetta e prosegue sul controllo successivo.
                    if (key === 'Enter' || i < 3) e.preventDefault();
                    accetta(i, proposte[scelta]);
                  } else if (key === ' ') {
                    e.preventDefault();
                    avanti(i);
                  }
                }}
              />
              {aperto && (
                <ul
                  id={`${lista}-lista`}
                  className={styles.proposte}
                  role="listbox"
                  aria-label={`Suggerimenti per la parola ${i + 1}`}
                  translate="no"
                >
                  {proposte.map((p, indice) => (
                    <li
                      id={`${lista}-opzione-${indice}`}
                      key={p}
                      role="option"
                      aria-selected={scelta === indice}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => accetta(i, p)}
                    >
                      <strong>{p.slice(0, prefisso.length)}</strong>
                      {p.slice(prefisso.length)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Le quattro parole numerate, o il codice vecchio in gruppi di quattro caratteri. */
export function ParoleCodice({
  codice,
  larghe = false,
}: {
  codice: string;
  /** Quattro colonne su schermo largo (creazione e cambio codice). */
  larghe?: boolean;
}): ReactNode {
  if (!codice.includes('-'))
    return (
      <p className={styles.vecchio} translate="no" data-zaino-codice="">
        {formattaCodice(codice)}
      </p>
    );
  return (
    <ol
      className={clsx(styles.elenco, larghe && styles.elencoLargo)}
      translate="no"
      aria-label="Le quattro parole del codice"
      data-zaino-codice=""
    >
      {codice.split('-').map((parola, i) => (
        <li key={i}>
          <span className={styles.numero} aria-hidden="true">
            {i + 1}
          </span>
          {parola}
        </li>
      ))}
    </ol>
  );
}
