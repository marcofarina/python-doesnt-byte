/**
 * Banco di prova del quaderno (piano pm/piano-2026-11-quaderno.md, fasi Q0–Q3):
 * ancoraggio, archivio locale, unione, evidenziatore in pagina e pannello Note,
 * contro la sandbox docs/quaderno-test.
 *
 * - L'unione (`src/lib/quaderno/unisci.ts`) si prova in Node, caricata con jiti.
 * - Ancoraggio e archivio si provano nel browser attraverso `window.__quaderno`
 *   (`src/lib/quaderno/sonda.ts`), sulla sandbox e sulla sua `?variante=2`, che
 *   simula una riscrittura della lezione.
 * - L'evidenziatore si prova come lo usa lo studente: selezione, clic sulla
 *   barra e sul testo evidenziato, `CSS.highlights` per vedere che cosa è
 *   disegnato.
 * - Il pannello Note si prova a 1440 px, dove le schede stanno accanto al
 *   testo: nota scritta dalla barra, allineamento, schede che non si
 *   sovrappongono, clic sul testo con nota, orfane dopo una riscrittura.
 *
 * - La pagina `/quaderno` (fase Q3) si prova come la usa lo studente: voci per
 *   volume e lezione, filtro, legenda, scarica → cancella → importa, link
 *   «Vai al testo» (`?annotazione=<id>`), orfane e pagine tolte. Il file del
 *   quaderno (`src/lib/quaderno/file.ts`) si prova anche in Node, con jiti.
 *
 * - Lo zaino (fase Q4): l'unione delle buste si prova in Node; la
 *   sincronizzazione con due contesti del browser (due dispositivi) contro il
 *   servizio locale di `npx wrangler dev` (servizi/zaino, porta 8787; per un
 *   altro indirizzo ZAINO_SERVER). Il servizio vede solo blob cifrati: il banco
 *   controlla che il testo di una nota non ci sia.
 *
 * - La pagina `/zaino` e la modalità temporanea (fase Q5): link `#codice=` che
 *   compila le quattro caselle e sparisce dall'indirizzo, creazione in tre
 *   passi (niente zaino prima che le parole riscritte siano giuste), «Non è il mio computer»
 *   (`localStorage` intatto, tutto in `sessionStorage`, niente dopo la chiusura
 *   della scheda, note del profilo di nuovo visibili dopo «Esci»), «Cambia
 *   codice» con gli stessi passi (il vecchio zaino risponde 404, il nuovo ha le
 *   stesse note), un 413 simulato che dà «zaino pieno» e il pallino sull'icona
 *   dello zaino nella navbar.
 *
 * Lavora contro `npm start` sulla porta 3000. Il browser è il Chrome installato
 * (`channel: 'chrome'`); per usarne un altro, QUADERNO_CHROME=/percorso/chrome.
 * Per un dev server su un'altra porta, QUADERNO_SERVER=http://localhost:3001.
 * Esce con codice 1 se un caso fallisce, 2 se manca il server o il browser.
 *
 * Uso: npm run quaderno:prova
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import jitiFactory from 'jiti';
import { chromium } from 'playwright-core';

const RADICE = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  '..',
);
const SERVER = process.env.QUADERNO_SERVER ?? 'http://localhost:3000';
const ZAINO = process.env.ZAINO_SERVER ?? 'http://localhost:8787';
const PAGINA = '/docs/quaderno-test/';

const esiti = [];
async function caso(nome, fn) {
  try {
    await fn();
    esiti.push({ nome, ok: true });
  } catch (e) {
    esiti.push({
      nome,
      ok: false,
      errore: e.message.split('\n').slice(0, 6).join(' | '),
    });
  }
}

/* ------------------------------------------------------------------ unione */

function annotazione(id, cambi = {}) {
  return {
    id,
    pagina: 'default/quaderno-test',
    selettore: { esatto: id, prima: '', dopo: '', inizio: 0, titolo: null },
    colore: 'giallo',
    nota: '',
    creata: '2026-11-01T10:00:00.000Z',
    modificata: '2026-11-01T10:00:00.000Z',
    dispositivo: 'aaaa',
    ...cambi,
  };
}

function quaderno(annotazioni, legenda = {}, legendaModificata) {
  return {
    formato: 1,
    annotazioni,
    legenda: { giallo: '', verde: '', azzurro: '', rosa: '', ...legenda },
    legendaModificata: legendaModificata ?? '1970-01-01T00:00:00.000Z',
  };
}

const lapide = (id, modificata, dispositivo = 'aaaa') =>
  annotazione(id, {
    selettore: { esatto: '', prima: '', dopo: '', inizio: 0, titolo: null },
    colore: null,
    modificata,
    dispositivo,
    cancellata: true,
  });

async function proveUnione() {
  const jiti = jitiFactory(import.meta.url, { interopDefault: true });
  const { unisci } = jiti(path.join(RADICE, 'src/lib/quaderno/unisci.ts'));

  // Due dispositivi con modifiche in conflitto, a parità di ora, lapidi e
  // annotazioni che stanno da una parte sola.
  const a = quaderno(
    [
      annotazione('a1', { creata: '2026-11-01T09:00:00.000Z' }),
      annotazione('c1', {
        nota: 'vecchia',
        modificata: '2026-11-02T10:00:00.000Z',
      }),
      annotazione('c2', {
        colore: 'verde',
        dispositivo: 'aaaa',
        modificata: '2026-11-03T10:00:00.000Z',
      }),
      annotazione('c3', { modificata: '2026-11-04T10:00:00.000Z' }),
      lapide('c4', '2026-11-05T10:00:00.000Z'),
    ],
    { giallo: 'da ricordare' },
    '2026-11-02T00:00:00.000Z',
  );
  const b = quaderno(
    [
      annotazione('b1', {
        creata: '2026-11-01T11:00:00.000Z',
        dispositivo: 'bbbb',
      }),
      annotazione('c1', {
        nota: 'nuova',
        modificata: '2026-11-03T10:00:00.000Z',
        dispositivo: 'bbbb',
      }),
      annotazione('c2', {
        colore: 'rosa',
        dispositivo: 'bbbb',
        modificata: '2026-11-03T10:00:00.000Z',
      }),
      lapide('c3', '2026-11-05T10:00:00.000Z', 'bbbb'),
      annotazione('c4', {
        modificata: '2026-11-04T10:00:00.000Z',
        dispositivo: 'bbbb',
      }),
    ],
    { verde: 'domande' },
    '2026-11-03T00:00:00.000Z',
  );

  await caso('unione: unisci(a, b) uguale a unisci(b, a)', () => {
    assert.deepEqual(unisci(a, b), unisci(b, a));
  });
  await caso('unione: unisci(a, a) uguale ad a', () => {
    assert.deepEqual(unisci(a, a), a);
    const ab = unisci(a, b);
    assert.deepEqual(unisci(ab, ab), ab);
    assert.deepEqual(unisci(ab, b), ab);
  });
  await caso(
    'unione: vince la modifica più recente, a parità il dispositivo maggiore',
    () => {
      const per = new Map(unisci(a, b).annotazioni.map((x) => [x.id, x]));
      assert.equal(per.get('c1').nota, 'nuova');
      assert.equal(per.get('c2').colore, 'rosa');
      assert.ok(per.has('a1') && per.has('b1'));
      assert.equal(unisci(a, b).legenda.verde, 'domande');
    },
  );
  await caso(
    'unione: una lapide più recente vince su una modifica più vecchia',
    () => {
      const per = new Map(unisci(a, b).annotazioni.map((x) => [x.id, x]));
      assert.equal(per.get('c3').cancellata, true);
      assert.equal(per.get('c4').cancellata, true);
      // E il contrario: una modifica dopo la lapide la batte.
      const tardi = quaderno([
        annotazione('c3', { modificata: '2026-11-06T10:00:00.000Z' }),
      ]);
      const r = unisci(unisci(a, b), tardi).annotazioni.find(
        (x) => x.id === 'c3',
      );
      assert.equal(r.cancellata, undefined);
    },
  );
}

/* ---------------------------------------------------------------- browser */

/** Tutte le posizioni di una frase nel testo, con gli spazi elastici. */
function trova(testo, frase) {
  const re = new RegExp(
    frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'),
    'g',
  );
  return [...testo.matchAll(re)].map((m) => ({
    inizio: m.index,
    fine: m.index + m[0].length,
  }));
}

function una(testo, frase) {
  const r = trova(testo, frase);
  assert.equal(r.length, 1, `«${frase}» compare ${r.length} volte`);
  return r[0];
}

async function apri(page, variante = 1) {
  const q = variante === 2 ? '?variante=2' : '';
  await page.goto(`${SERVER}${PAGINA}${q}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(
    (v) =>
      window.__quaderno && document.querySelector(`[data-variante="${v}"]`),
    variante,
  );
}

const sonda = (page, fn, arg) => page.evaluate(fn, arg);

async function proveBrowser(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  const erroriPagina = [];
  page.on('pageerror', (e) => erroriPagina.push(e.message));

  await apri(page);
  await sonda(page, () => window.__quaderno.svuota());
  let testo = await sonda(page, () => window.__quaderno.testo());
  const ann = {};

  await caso('pagina: chiave `default/quaderno-test`', async () => {
    assert.equal(
      await sonda(page, () => window.__quaderno.pagina()),
      'default/quaderno-test',
    );
  });

  await caso(
    'testo: virgolette curve e codice della prosa dentro, runner e spoiler coperto fuori',
    () => {
      una(testo, 'la chiama “il mio regno”');
      una(testo, 'basta len(scaffale), e il valore None indica');
      assert.ok(
        !testo.includes('print(len(scaffale))'),
        'il codice del runner è nel testo',
      );
      assert.ok(
        !testo.includes('quarantadue'),
        'lo spoiler coperto è nel testo',
      );
    },
  );

  await caso(
    'citazione unica → ritrovata identica, anche dopo il ricaricamento',
    async () => {
      const { inizio, fine } = una(
        testo,
        'Madama Pince la chiama “il mio regno”',
      );
      ann.unica = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'giallo'),
        [inizio, fine],
      );
      assert.equal(ann.unica.selettore.esatto, testo.slice(inizio, fine));
      assert.equal(ann.unica.selettore.titolo, 'una-citazione-unica');
      await page.waitForTimeout(400);
      await apri(page);
      const salvata = await sonda(
        page,
        () => window.__quaderno.quaderno().annotazioni,
      );
      assert.deepEqual(
        salvata.map((x) => x.id),
        [ann.unica.id],
      );
      assert.deepEqual(
        await sonda(
          page,
          (s) => window.__quaderno.ancora(s),
          ann.unica.selettore,
        ),
        { inizio, fine },
      );
    },
  );

  await caso(
    'frase ripetuta → ritrovata quella giusta grazie al contesto',
    async () => {
      const posti = trova(
        testo,
        'Ogni volume ha il suo posto e nessuno lo sposta.',
      );
      assert.equal(posti.length, 3);
      ann.ripetuta = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'verde'),
        [posti[1].inizio, posti[1].fine],
      );
      const s = ann.ripetuta.selettore;
      assert.equal(s.titolo, 'secondo-scaffale');
      assert.deepEqual(
        await sonda(page, (x) => window.__quaderno.ancora(x), s),
        posti[1],
      );
      // Senza indizi di posizione né titolo decide il solo contesto.
      assert.deepEqual(
        await sonda(page, (x) => window.__quaderno.ancora(x), {
          ...s,
          inizio: 0,
          titolo: null,
        }),
        posti[1],
      );
    },
  );

  await caso(
    'selezione che attraversa un runner → il testo del runner non entra',
    async () => {
      const a = await sonda(page, () => {
        const radice = document.querySelector('.theme-doc-markdown');
        const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
        let da = null;
        let a = null;
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (n.data.includes('Prima del programma')) da = n;
          if (n.data.includes('Dopo il programma')) a = n;
        }
        window.getSelection().setBaseAndExtent(da, 0, a, a.data.length);
        return window.__quaderno.aggiungiSelezione('azzurro');
      });
      assert.ok(a, 'nessuna annotazione dalla selezione');
      assert.match(a.selettore.esatto, /^Prima del programma/);
      assert.match(a.selettore.esatto, /anche lei\.$/);
      assert.ok(
        !/print|scaffale =/.test(a.selettore.esatto),
        `il runner è entrato: ${a.selettore.esatto}`,
      );
    },
  );

  // Riscrittura: si annota sulla variante 1, si ritrova sulla 2.
  await caso(
    'riscrittura: una parola cambiata → ritrovata con la ricerca approssimata',
    async () => {
      const w = una(
        testo,
        'Il bibliotecario segna ogni prestito su un registro di carta.',
      );
      ann.parola = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'rosa'),
        [w.inizio, w.fine],
      );
      await page.waitForTimeout(400);
      await apri(page, 2);
      const testo2 = await sonda(page, () => window.__quaderno.testo());
      const atteso = una(
        testo2,
        'Il bibliotecario segna ogni prestito su un registro di cartone.',
      );
      const r = await sonda(
        page,
        (s) => window.__quaderno.ancora(s),
        ann.parola.selettore,
      );
      assert.ok(r, 'orfana');
      assert.equal(r.inizio, atteso.inizio);
      // Parola intera e punto finale: la ricerca approssimata si aggancia ai
      // bordi delle parole.
      assert.equal(r.fine, atteso.fine);
      // La citazione unica, prima del paragrafo riscritto, resta identica.
      const u = await sonda(
        page,
        (s) => window.__quaderno.ancora(s),
        ann.unica.selettore,
      );
      assert.equal(testo2.slice(u.inizio, u.fine), ann.unica.selettore.esatto);
    },
  );

  await caso('riscrittura: frase tolta → orfana', async () => {
    await apri(page);
    const t = una(
      testo,
      'Quando il registro si riempie, ne apre uno nuovo e ripone il vecchio in cantina.',
    );
    ann.tolta = await sonda(
      page,
      ([i, f]) => window.__quaderno.aggiungi(i, f, null),
      [t.inizio, t.fine],
    );
    await page.waitForTimeout(400);
    await apri(page, 2);
    assert.equal(
      await sonda(
        page,
        (s) => window.__quaderno.ancora(s),
        ann.tolta.selettore,
      ),
      null,
    );
    // L'orfana non sparisce dall'archivio.
    const ids = await sonda(page, () =>
      window.__quaderno.quaderno().annotazioni.map((x) => x.id),
    );
    assert.ok(ids.includes(ann.tolta.id));
  });

  await caso(
    "archivio: un'altra scheda vede le annotazioni nuove (evento storage)",
    async () => {
      await apri(page);
      const altra = await ctx.newPage();
      await apri(altra);
      const { inizio, fine } = una(
        testo,
        'Di notte resta accesa solo la lampada',
      );
      const a = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'giallo'),
        [inizio, fine],
      );
      await altra.waitForFunction(
        (id) =>
          window.__quaderno.quaderno().annotazioni.some((x) => x.id === id),
        a.id,
        { timeout: 3000 },
      );
      await altra.close();
    },
  );

  await caso('archivio: svuota toglie il quaderno dal browser', async () => {
    await sonda(page, () => window.__quaderno.svuota());
    assert.equal(
      await sonda(page, () => window.__quaderno.quaderno().annotazioni.length),
      0,
    );
    assert.equal(
      await sonda(page, () => localStorage.getItem('pdb:quaderno')),
      null,
    );
  });

  await caso('nessun errore in pagina', () => {
    assert.deepEqual(erroriPagina, []);
  });
  await ctx.close();
}

/* ----------------------------------------------------------- evidenziatore */

/** Seleziona una frase che sta in un solo nodo di testo della lezione. */
async function seleziona(page, frase, dentro = '.theme-doc-markdown') {
  const ok = await page.evaluate(
    ([f, sel]) => {
      const radice = document.querySelector(sel);
      const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const i = n.data.indexOf(f);
        if (i < 0) continue;
        window.getSelection().setBaseAndExtent(n, i, n, i + f.length);
        return true;
      }
      return false;
    },
    [frase, dentro],
  );
  assert.ok(ok, `«${frase}» non trovata in ${dentro}`);
}

const misura = (page, nome) =>
  page.evaluate((n) => CSS.highlights.get(n)?.size ?? 0, nome);

const BARRA = '[data-quaderno-barra]';
const MENU = '[data-quaderno-menu]';

async function proveEvidenziatore(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  const erroriPagina = [];
  page.on('pageerror', (e) => erroriPagina.push(e.message));
  await apri(page);
  await sonda(page, () => window.__quaderno.svuota());
  await apri(page);
  const frase = 'I più consultati sono quelli delle montagne.';

  await caso(
    'barra: selezione nella prosa → giallo → un highlight',
    async () => {
      await seleziona(page, frase);
      await page.waitForSelector(BARRA, { timeout: 2000 });
      assert.equal(
        await page.locator(`${BARRA} [data-azione="togli"]`).count(),
        0,
      );
      await page.click(`${BARRA} [data-colore="giallo"]`);
      await page.waitForFunction(
        () => CSS.highlights.get('pdb-giallo')?.size === 1,
        null,
        { timeout: 2000 },
      );
      await page.waitForSelector(BARRA, { state: 'detached', timeout: 2000 });
      const [a] = await sonda(
        page,
        () => window.__quaderno.quaderno().annotazioni,
      );
      assert.equal(a.selettore.esatto, frase);
      assert.equal(a.colore, 'giallo');
    },
  );

  await caso(
    'barra: ricaricata la pagina, l’highlight c’è ancora',
    async () => {
      await page.waitForTimeout(400);
      await apri(page);
      await page.waitForFunction(
        () => CSS.highlights.get('pdb-giallo')?.size === 1,
        null,
        { timeout: 3000 },
      );
    },
  );

  await caso(
    'barra: la stessa frase riselezionata → «Togli» e cambio di colore senza doppioni',
    async () => {
      await seleziona(page, frase);
      await page.waitForSelector(BARRA, { timeout: 2000 });
      assert.equal(
        await page.getAttribute(
          `${BARRA} [data-colore="giallo"]`,
          'aria-pressed',
        ),
        'true',
      );
      assert.equal(
        await page.locator(`${BARRA} [data-azione="togli"]`).count(),
        1,
      );
      await page.click(`${BARRA} [data-colore="verde"]`);
      await page.waitForFunction(
        () =>
          CSS.highlights.get('pdb-verde')?.size === 1 &&
          CSS.highlights.get('pdb-giallo')?.size === 0,
        null,
        { timeout: 2000 },
      );
      const vive = await sonda(page, () =>
        window.__quaderno.quaderno().annotazioni.filter((x) => !x.cancellata),
      );
      assert.equal(vive.length, 1);
    },
  );

  await caso('barra: Esc la chiude, Tab ci entra', async () => {
    await seleziona(page, 'Il dizionario di latino');
    await page.waitForSelector(BARRA, { timeout: 2000 });
    await page.keyboard.press('Tab');
    assert.ok(
      await page.evaluate(() =>
        document.activeElement?.closest('[data-quaderno-barra]'),
      ),
      'il fuoco non è nella barra',
    );
    await page.keyboard.press('ArrowRight');
    assert.equal(
      await page.evaluate(() => document.activeElement?.dataset.colore),
      'verde',
    );
    await page.keyboard.press('Escape');
    await page.waitForSelector(BARRA, { state: 'detached', timeout: 1000 });
    await page.evaluate(() => window.getSelection().removeAllRanges());
  });

  await caso(
    'barra: selezione dentro il PyRunner → nessuna barra',
    async () => {
      await page.waitForSelector('[data-runner] .cm-line');
      await seleziona(page, 'print', '[data-runner]');
      await page.waitForTimeout(800);
      assert.equal(await page.locator(BARRA).count(), 0);
      await page.evaluate(() => window.getSelection().removeAllRanges());
    },
  );

  await caso(
    'menu: clic sull’evidenziazione → menu → «Togli» → 0',
    async () => {
      const p = await page.evaluate(() => {
        const [r] = CSS.highlights.get('pdb-verde');
        const q = r.getClientRects()[0];
        return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
      });
      await page.mouse.click(p.x, p.y);
      await page.waitForSelector(MENU, { timeout: 2000 });
      assert.equal(
        await page.getAttribute(
          `${MENU} [data-colore="verde"]`,
          'aria-pressed',
        ),
        'true',
      );
      await page.click(`${MENU} [data-azione="togli"]`);
      await page.waitForFunction(
        () => CSS.highlights.get('pdb-verde')?.size === 0,
        null,
        { timeout: 2000 },
      );
      await page.waitForSelector(MENU, { state: 'detached', timeout: 1000 });
    },
  );

  await caso('evidenziatore: nessun errore in pagina', () => {
    assert.deepEqual(erroriPagina, []);
  });
  await sonda(page, () => window.__quaderno.svuota());
  await ctx.close();

  // Un browser senza la Custom Highlight API.
  const vecchio = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  await vecchio.addInitScript(() => {
    Object.defineProperty(CSS, 'highlights', {
      value: undefined,
      configurable: true,
    });
  });
  const p2 = await vecchio.newPage();
  const errori2 = [];
  p2.on('pageerror', (e) => errori2.push(e.message));
  p2.on('console', (m) => m.type() === 'error' && errori2.push(m.text()));
  await caso(
    'senza CSS.highlights: niente barra, niente errori in console',
    async () => {
      await apri(p2);
      assert.equal(await p2.evaluate(() => CSS.highlights), undefined);
      await seleziona(p2, frase);
      await p2.waitForTimeout(800);
      assert.equal(await p2.locator(BARRA).count(), 0);
      assert.deepEqual(errori2, []);
    },
  );
  await vecchio.close();
}

/* ------------------------------------------------------------------- note */

const NOTE = '[data-note]';

/** Il posto (offset) di una frase unica nel testo della pagina. */
async function posto(page, frase) {
  const testo = await sonda(page, () => window.__quaderno.testo());
  return una(testo, frase);
}

/** Bordo alto della prima riga del testo di un'annotazione, nel viewport. */
const altoTesto = (page, selettore) =>
  page.evaluate((s) => {
    const q = window.__quaderno;
    const o = q.ancora(s);
    const radice = document.querySelector('.theme-doc-markdown');
    const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
    // Stesso offset del testo evidenziabile: si cerca il nodo dalla frase.
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const i = n.data.indexOf(s.esatto);
      if (i < 0) continue;
      const r = document.createRange();
      r.setStart(n, i);
      r.setEnd(n, i + s.esatto.length);
      return o ? r.getClientRects()[0].top : null;
    }
    return null;
  }, selettore);

const altoScheda = (page, id) =>
  page.evaluate(
    (x) =>
      document
        .querySelector(`[data-note] [data-nota-id="${x}"]`)
        ?.getBoundingClientRect().top ?? null,
    id,
  );

async function proveNote(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  // Il pannello Note aperto, come se lo studente l'avesse aperto prima.
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('pdb.colonna.aperta'))
      sessionStorage.setItem('pdb.colonna.aperta', 'note');
  });
  const page = await ctx.newPage();
  const erroriPagina = [];
  page.on('pageerror', (e) => erroriPagina.push(e.message));
  await apri(page);
  await sonda(page, () => window.__quaderno.svuota());
  await apri(page);
  const testoNota = 'Da chiedere a Madama Pince.';

  await caso(
    'note: «Nota» nella barra → scheda in modifica → salvata nel pannello e nel quaderno',
    async () => {
      await page.waitForSelector(NOTE, { timeout: 3000 });
      await seleziona(page, 'Il dizionario di latino');
      await page.waitForSelector(BARRA, { timeout: 2000 });
      await page.click(`${BARRA} [data-azione="nota"]`);
      await page.waitForFunction(
        () =>
          document.activeElement?.tagName === 'TEXTAREA' &&
          document.activeElement.closest('[data-note]'),
        null,
        { timeout: 2000 },
      );
      // La bozza non è ancora nel quaderno.
      assert.equal(
        await sonda(
          page,
          () => window.__quaderno.quaderno().annotazioni.length,
        ),
        0,
      );
      await page.keyboard.type(testoNota);
      await page.click(`${NOTE} [data-azione="salva"]`);
      const [a] = await sonda(
        page,
        () => window.__quaderno.quaderno().annotazioni,
      );
      assert.equal(a.nota, testoNota);
      assert.equal(a.colore, null);
      assert.equal(a.selettore.esatto, 'Il dizionario di latino');
      const scheda = page.locator(`${NOTE} [data-nota-id="${a.id}"]`);
      assert.match(await scheda.innerText(), /Madama Pince/);
      await page.waitForFunction(
        () => CSS.highlights.get('pdb-con-nota')?.size === 1,
        null,
        { timeout: 2000 },
      );
    },
  );

  await caso(
    'note: a 1440 px la scheda sta entro 8 px dall’altezza del suo testo',
    async () => {
      const [a] = await sonda(
        page,
        () => window.__quaderno.quaderno().annotazioni,
      );
      await page.waitForTimeout(400);
      const t = await altoTesto(page, a.selettore);
      const s = await altoScheda(page, a.id);
      assert.ok(t !== null && s !== null, 'testo o scheda mancanti');
      assert.ok(Math.abs(t - s) <= 8, `scarto di ${Math.round(t - s)} px`);
    },
  );

  await caso(
    'note: due note sulla stessa riga → schede che non si sovrappongono',
    async () => {
      const x = await posto(page, 'Sul primo scaffale stanno gli atlanti');
      const y = await posto(page, 'rilegati in pelle verde');
      const a1 = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'giallo', 'Prima nota.'),
        [x.inizio, x.fine],
      );
      const a2 = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'rosa', 'Seconda nota.'),
        [y.inizio, y.fine],
      );
      await page.waitForTimeout(600);
      const t1 = await altoTesto(page, a1.selettore);
      const t2 = await altoTesto(page, a2.selettore);
      assert.ok(
        Math.abs(t1 - t2) < 2,
        'le due frasi non sono sulla stessa riga',
      );
      const r = await page.evaluate(
        (ids) =>
          ids.map((id) => {
            const q = document
              .querySelector(`[data-note] [data-nota-id="${id}"]`)
              .getBoundingClientRect();
            return { top: q.top, bottom: q.bottom };
          }),
        [a1.id, a2.id],
      );
      assert.ok(
        r[0].bottom <= r[1].top || r[1].bottom <= r[0].top,
        `schede sovrapposte: ${JSON.stringify(r)}`,
      );
    },
  );

  await caso(
    'note: clic sul testo con nota → pannello aperto sulla sua scheda',
    async () => {
      // Pannello chiuso dal suo pulsante.
      await page.click('[data-colonna] button[aria-expanded="true"]');
      await page.waitForSelector(NOTE, { state: 'detached', timeout: 2000 });
      const [a] = await sonda(page, () =>
        window.__quaderno
          .quaderno()
          .annotazioni.filter((x) => x.nota === 'Seconda nota.'),
      );
      const p = await page.evaluate(() => {
        const r = [...CSS.highlights.get('pdb-rosa')][0];
        const q = r.getClientRects()[0];
        return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
      });
      await page.mouse.click(p.x, p.y);
      await page.waitForSelector(NOTE, { timeout: 2000 });
      await page.waitForFunction(
        (id) =>
          document.activeElement?.closest('[data-nota-id]')?.dataset.notaId ===
          id,
        a.id,
        { timeout: 2000 },
      );
      assert.equal(await page.locator(MENU).count(), 0);
    },
  );

  await caso(
    'note: riscrittura → la nota sulla frase tolta finisce in «Non ritrovo il punto»',
    async () => {
      const t = await posto(
        page,
        'Quando il registro si riempie, ne apre uno nuovo e ripone il vecchio in cantina.',
      );
      const a = await sonda(
        page,
        ([i, f]) => window.__quaderno.aggiungi(i, f, null, 'Nota orfana.'),
        [t.inizio, t.fine],
      );
      await page.waitForTimeout(400);
      await apri(page, 2);
      await page.waitForSelector(
        `[data-note-orfane] [data-nota-id="${a.id}"]`,
        { timeout: 3000 },
      );
      // Le altre restano accanto al loro testo.
      assert.equal(
        await page.locator(`[data-note-orfane] [data-nota-id]`).count(),
        1,
      );
    },
  );

  await caso('note: nessun errore in pagina', () => {
    assert.deepEqual(erroriPagina, []);
  });
  await sonda(page, () => window.__quaderno.svuota());
  await ctx.close();
}

/* ------------------------------------------------------- file del quaderno */

async function proveFile() {
  const jiti = jitiFactory(import.meta.url, { interopDefault: true });
  const { scrivi, leggi, nomeFile } = jiti(
    path.join(RADICE, 'src/lib/quaderno/file.ts'),
  );
  const lezioni = [
    {
      chiave: 'programmatore/variabili',
      titolo: 'Le variabili',
      volume: 'Manuale del Programmatore',
    },
    {
      chiave: 'archivista/che-cosa-fa-un-dbms',
      titolo: 'Che cosa fa un DBMS',
      volume: 'Manuale dell’Archivista',
    },
  ];
  const q = quaderno(
    [
      annotazione('f1', {
        pagina: 'archivista/che-cosa-fa-un-dbms',
        selettore: {
          esatto: 'Una “citazione” con l’apice, è così — città 😀',
          prima: '',
          dopo: '',
          inizio: 40,
          titolo: null,
        },
        nota: 'Prima riga.\nSeconda riga, con <!-- e --> dentro.',
      }),
      annotazione('f2', {
        pagina: 'programmatore/variabili',
        colore: null,
        nota: 'Solo nota',
      }),
      annotazione('f3', { pagina: 'volume/tolto' }),
      lapide('f4', '2026-11-05T10:00:00.000Z'),
    ],
    { giallo: 'da ricordare' },
    '2026-11-02T00:00:00.000Z',
  );
  const testo = scrivi(q, lezioni, new Date(2026, 10, 16));

  await caso('file: nome con la data locale', () => {
    assert.equal(
      nomeFile(new Date(2026, 10, 6)),
      'quaderno-python-doesnt-byte-2026-11-06.md',
    );
  });
  await caso('file: lezioni nell’ordine dell’elenco, citazioni e note', () => {
    const volume1 = testo.indexOf('## Manuale del Programmatore');
    const volume2 = testo.indexOf('## Manuale dell’Archivista');
    const tolte = testo.indexOf('## Pagina spostata o tolta');
    assert.ok(volume1 >= 0 && volume1 < volume2 && volume2 < tolte);
    assert.ok(testo.includes('### Che cosa fa un DBMS'));
    assert.ok(
      testo.includes('> Una “citazione” con l’apice, è così — città 😀'),
    );
    assert.ok(testo.includes('**Giallo** (da ricordare)'));
    assert.ok(testo.includes('**Nota:** Prima riga.  \nSeconda riga'));
    assert.ok(testo.includes('Solo nota'));
    assert.ok(testo.includes('### volume/tolto'));
  });
  await caso('file: l’ultima riga si legge e dà lo stesso quaderno', () => {
    const r = leggi(testo);
    assert.equal(r.ok, true);
    // Lapidi comprese: l'importazione è fedele.
    assert.deepEqual(r.quaderno, q);
  });
  await caso('file: formato più nuovo e file rovinati', () => {
    assert.equal(
      leggi(testo.replace(/pdb-quaderno 1 /, 'pdb-quaderno 2 ')).motivo,
      'nuovo',
    );
    assert.equal(leggi('# Un altro file\n').motivo, 'illeggibile');
    assert.equal(leggi('<!-- pdb-quaderno 1 AAAA!! -->').motivo, 'illeggibile');
    assert.equal(
      leggi(testo.replace(/(pdb-quaderno 1 )\S{20}/, '$1AAAAAAAAAAAAAAAAAAAA'))
        .ok,
      false,
    );
  });
}

/* --------------------------------------------------------- pagina quaderno */

const VOCI = '[data-quaderno-voce]';

async function proveQuaderno(browser) {
  await proveFile();

  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  const erroriPagina = [];
  page.on('pageerror', (e) => erroriPagina.push(e.message));

  const sel = (esatto, inizio) => ({
    esatto,
    prima: '',
    dopo: '',
    inizio,
    titolo: null,
  });
  const base = quaderno(
    [
      annotazione('a1', {
        pagina: 'archivista/che-cosa-fa-un-dbms',
        selettore: sel('seconda citazione', 200),
        colore: 'verde',
        nota: 'una chiave',
        creata: '2026-11-02T10:00:00.000Z',
        modificata: '2026-11-02T10:00:00.000Z',
      }),
      annotazione('a2', {
        pagina: 'programmatore/variabili',
        selettore: sel('citazione nel primo volume', 10),
      }),
      annotazione('a3', {
        pagina: 'archivista/che-cosa-fa-un-dbms',
        selettore: sel('prima citazione', 50),
        colore: null,
        nota: 'solo nota',
        creata: '2026-11-03T10:00:00.000Z',
        modificata: '2026-11-03T10:00:00.000Z',
      }),
      annotazione('a4', {
        pagina: 'artefice/inesistente',
        selettore: sel('pagina tolta', 0),
      }),
      annotazione('a5', {
        pagina: 'archivista/che-cosa-fa-un-dbms',
        selettore: sel('punto perso', 90),
        creata: '2026-11-04T10:00:00.000Z',
        modificata: '2026-11-04T10:00:00.000Z',
      }),
    ],
    { giallo: 'da ricordare' },
    '2026-11-02T00:00:00.000Z',
  );

  async function inietta(q = base) {
    await page.goto(`${SERVER}/quaderno/`, { waitUntil: 'networkidle' });
    await page.evaluate(
      ([json, orfane]) => {
        localStorage.setItem('pdb:quaderno', json);
        localStorage.setItem('pdb:quaderno-orfane', orfane);
      },
      [
        JSON.stringify(q),
        JSON.stringify({ 'archivista/che-cosa-fa-un-dbms': ['a5'] }),
      ],
    );
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('h1');
  }
  const testi = (s) => page.locator(s).allInnerTexts();
  const letto = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('pdb:quaderno')));
  const perId = (q) => ({
    ...q,
    annotazioni: [...q.annotazioni].sort((x, y) => (x.id < y.id ? -1 : 1)),
  });

  await caso('quaderno: icona nella navbar verso /quaderno/', async () => {
    await page.goto(`${SERVER}/`, { waitUntil: 'networkidle' });
    const href = await page
      .locator('a[aria-label="Il tuo quaderno"]')
      .getAttribute('href');
    assert.ok(href.endsWith('/quaderno/'), href);
  });

  await caso('quaderno: pagina noindex', async () => {
    await inietta();
    assert.equal(
      await page.locator('meta[name="robots"]').getAttribute('content'),
      'noindex, nofollow',
    );
  });

  await caso(
    'quaderno: voci per volume e lezione nell’ordine della TOC, orfane e pagine tolte a parte',
    async () => {
      const h2 = await testi('main h2');
      assert.deepEqual(
        h2.filter((t) => !/^Legenda/.test(t)),
        [
          'Manuale del Programmatore',
          'Manuale dell’Archivista',
          'Non ritrovo il punto',
          'Pagina spostata o tolta',
        ],
      );
      // Dentro la lezione, nell'ordine del testo: a3 (offset 50) prima di a1 (200).
      const ids = await page
        .locator(`main > section ${VOCI}`)
        .evaluateAll((el) => el.map((x) => x.dataset.quadernoVoce));
      assert.deepEqual(ids, ['a2', 'a3', 'a1', 'a5', 'a4']);
      assert.equal(
        await page.locator(`[data-quaderno-orfane] ${VOCI}`).count(),
        1,
      );
      assert.equal(
        await page.locator(`[data-quaderno-tolte] ${VOCI}`).count(),
        1,
      );
    },
  );

  await caso(
    'quaderno: ogni voce porta alla lezione con ?annotazione=',
    async () => {
      const href = await page
        .locator('[data-quaderno-voce="a1"] a')
        .getAttribute('href');
      assert.match(href, /che-cosa-fa-un-dbms\/?\?annotazione=a1$/);
      // La pagina tolta non ha una lezione a cui andare.
      assert.equal(
        await page.locator('[data-quaderno-voce="a4"] a').count(),
        0,
      );
    },
  );

  await caso('quaderno: il filtro per colore e il conteggio', async () => {
    await page.click('[data-filtro="verde"]');
    assert.equal(await page.locator(VOCI).count(), 1);
    assert.match(await page.locator('[data-filtro="verde"]').innerText(), /1/);
    await page.click('[data-filtro="verde"]');
    assert.equal(await page.locator(VOCI).count(), 5);
  });

  await caso(
    'quaderno: la legenda si scrive e resta nel quaderno',
    async () => {
      await page.fill('[data-legenda="verde"]', 'domande');
      await page.waitForTimeout(600);
      assert.equal((await letto()).legenda.verde, 'domande');
      assert.match(
        await page.locator('[data-filtro="verde"]').innerText(),
        /Verde · domande/,
      );
      assert.match(
        await page.locator('[data-filtro="giallo"]').innerText(),
        /Giallo · da ricordare/,
      );
    },
  );

  await caso(
    'quaderno: l’avviso dice che le note sono solo in questo browser',
    async () => {
      const t = await page.locator('[data-quaderno-avviso]').innerText();
      assert.match(t, /5 annotazioni salvate solo in questo browser/);
      assert.match(t, /Se questo computer non è tuo, cancella le note/);
    },
  );

  let file = '';
  let prima;
  await caso(
    'quaderno: scarica → cancella → importa → stesso quaderno',
    async () => {
      await inietta();
      prima = perId(await letto());
      const [scaricato] = await Promise.all([
        page.waitForEvent('download'),
        page.click('[data-azione="scarica"]'),
      ]);
      assert.match(
        scaricato.suggestedFilename(),
        /^quaderno-python-doesnt-byte-\d{4}-\d{2}-\d{2}\.md$/,
      );
      const { readFile } = await import('node:fs/promises');
      file = await readFile(await scaricato.path(), 'utf8');
      assert.match(file, /^# Il mio quaderno/);
      assert.ok(file.includes('### Che cosa fa un DBMS'));

      // Cancella con conferma: il primo clic non cancella.
      await page.click('[data-azione="cancella"]');
      assert.equal((await letto()).annotazioni.length, 5);
      await page.click('[data-azione="conferma-cancella"]');
      assert.equal(
        await page.evaluate(() => localStorage.getItem('pdb:quaderno')),
        null,
      );
      assert.equal(await page.locator(VOCI).count(), 0);

      await page.setInputFiles('[data-importa-file]', {
        name: 'quaderno.md',
        mimeType: 'text/markdown',
        buffer: Buffer.from(file),
      });
      await page.waitForFunction(() =>
        /arrivate/.test(
          document.querySelector('[data-quaderno-messaggio]').textContent,
        ),
      );
      await page.waitForTimeout(600);
      assert.deepEqual(perId(await letto()), prima);
      assert.equal(await page.locator(VOCI).count(), 5);
    },
  );

  await caso('quaderno: importare due volte non fa doppioni', async () => {
    await page.setInputFiles('[data-importa-file]', {
      name: 'quaderno.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from(file),
    });
    await page.waitForFunction(() =>
      /Nessuna annotazione nuova/.test(
        document.querySelector('[data-quaderno-messaggio]').textContent,
      ),
    );
    const msg = await page.locator('[data-quaderno-messaggio]').innerText();
    assert.match(msg, /5 erano già nel quaderno/);
    await page.waitForTimeout(600);
    assert.equal((await letto()).annotazioni.length, 5);
    assert.deepEqual(perId(await letto()), prima);
  });

  await caso('quaderno: un file rovinato non cambia il quaderno', async () => {
    await page.setInputFiles('[data-importa-file]', {
      name: 'rotto.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from(
        file.replace(/(pdb-quaderno 1 )\S{30}/, '$1AAAAAAAA'),
      ),
    });
    await page.waitForFunction(() =>
      /non sembra un file del quaderno/.test(
        document.querySelector('[data-quaderno-messaggio]').textContent,
      ),
    );
    await page.waitForTimeout(600);
    assert.deepEqual(perId(await letto()), prima);
  });

  await caso(
    'quaderno: un file più vecchio non riporta indietro una modifica',
    async () => {
      // Il file è del 2026-11-04; qui l'annotazione a1 è stata modificata dopo.
      await inietta({
        ...base,
        annotazioni: base.annotazioni.map((a) =>
          a.id === 'a1'
            ? {
                ...a,
                nota: 'più recente',
                modificata: '2026-11-20T10:00:00.000Z',
              }
            : a,
        ),
      });
      await page.setInputFiles('[data-importa-file]', {
        name: 'quaderno.md',
        mimeType: 'text/markdown',
        buffer: Buffer.from(file),
      });
      await page.waitForFunction(() =>
        /già nel quaderno/.test(
          document.querySelector('[data-quaderno-messaggio]').textContent,
        ),
      );
      await page.waitForTimeout(600);
      const a1 = (await letto()).annotazioni.find((a) => a.id === 'a1');
      assert.equal(a1.nota, 'più recente');
    },
  );

  // Dalla pagina alla lezione: sulla sandbox, con un'annotazione in fondo.
  await caso(
    '?annotazione=<id>: da /quaderno la lezione scorre al punto e apre la scheda',
    async () => {
      const ctx2 = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const p = await ctx2.newPage();
      const errori = [];
      p.on('pageerror', (e) => errori.push(e.message));
      await apri(p);
      await sonda(p, () => window.__quaderno.svuota());
      const testo = await sonda(p, () => window.__quaderno.testo());
      const o = una(testo, 'L’ultima riga della pagina chiude la sandbox.');
      const a = await sonda(
        p,
        ([i, f]) => window.__quaderno.aggiungi(i, f, 'giallo', 'in fondo'),
        [o.inizio, o.fine],
      );
      await p.waitForTimeout(600);
      await p.goto(`${SERVER}/quaderno/`, { waitUntil: 'networkidle' });
      await p.click(`[data-quaderno-voce="${a.id}"] a`);
      await p.waitForFunction(() => window.__quaderno, null, { timeout: 5000 });
      assert.match(p.url(), new RegExp(`\\?annotazione=${a.id}$`));
      await p.waitForFunction(() => window.scrollY > 300, null, {
        timeout: 5000,
      });
      await p.waitForSelector(`[data-note] [data-nota-id="${a.id}"]`, {
        timeout: 3000,
      });
      await p.waitForTimeout(800);
      const alto = await altoTesto(p, a.selettore);
      assert.ok(alto !== null && alto > 60 && alto < 850, `alto = ${alto}`);

      // Lo stesso con l'indirizzo scritto a mano (caricamento completo).
      await p.goto(`${SERVER}${PAGINA}?annotazione=${a.id}`, {
        waitUntil: 'networkidle',
      });
      await p.waitForFunction(() => window.scrollY > 300, null, {
        timeout: 5000,
      });
      await p.waitForSelector(`[data-note] [data-nota-id="${a.id}"]`, {
        timeout: 3000,
      });
      // Un id che non esiste non fa niente né rompe la pagina.
      await p.goto(`${SERVER}${PAGINA}?annotazione=non-esiste`, {
        waitUntil: 'networkidle',
      });
      await p.waitForTimeout(500);
      assert.deepEqual(errori, []);
      await sonda(p, () => window.__quaderno.svuota());
      await ctx2.close();
    },
  );

  await caso('quaderno: nessun errore in pagina', () => {
    assert.deepEqual(erroriPagina, []);
  });
  await ctx.close();
}

/* ------------------------------------------------------------- zaino */

async function proveBuste() {
  const jiti = jitiFactory(import.meta.url, { interopDefault: true });
  const { registraSezione, unisciContenuti, canonico } = jiti(
    path.join(RADICE, 'src/lib/zaino/sezioni.ts'),
  );
  // Una sezione giocattolo: un insieme di parole, unito per unione.
  registraSezione({
    nome: 'parole',
    formato: 1,
    vuota: () => [],
    leggi: () => [],
    scrivi: () => {},
    unisci: (a, b) => [...new Set([...a, ...b])].sort(),
    iscriviti: () => () => {},
    valida: (x) => (Array.isArray(x) ? x : null),
    svuota: () => {},
  });
  const busta = (sezioni) => ({ formato: 1, sezioni });
  const sez = (dati, modificata, formato = 1) => ({
    formato,
    modificata,
    dati,
  });
  const a = busta({
    parole: sez(['gatto'], '2026-11-01T10:00:00.000Z'),
    pyquest: sez({ livelli: 3 }, '2026-11-02T10:00:00.000Z'),
    futura: sez('vecchia', '2026-11-05T10:00:00.000Z'),
  });
  const b = busta({
    parole: sez(['cane'], '2026-11-03T10:00:00.000Z'),
    pyquest: sez({ livelli: 5 }, '2026-11-04T10:00:00.000Z'),
    futura: sez('nuova', '2026-11-01T10:00:00.000Z', 2),
  });

  await caso('zaino: unisciContenuti commutativa e idempotente', () => {
    const ab = unisciContenuti(a, b);
    assert.equal(canonico(ab), canonico(unisciContenuti(b, a)));
    assert.equal(canonico(unisciContenuti(ab, ab)), canonico(ab));
    assert.equal(canonico(unisciContenuti(ab, a)), canonico(ab));
  });

  await caso(
    'zaino: sezione nota unita con la sua regola, data della parte nuova',
    () => {
      const ab = unisciContenuti(a, b);
      assert.deepEqual(ab.sezioni.parole.dati, ['cane', 'gatto']);
      assert.equal(ab.sezioni.parole.modificata, '2026-11-03T10:00:00.000Z');
      // Una parte che non aggiunge niente non cambia la data.
      const sotto = busta({
        parole: sez(['cane'], '2026-12-01T00:00:00.000Z'),
      });
      const piu = busta({
        parole: sez(['cane', 'gatto'], '2026-11-03T10:00:00.000Z'),
      });
      assert.equal(
        unisciContenuti(sotto, piu).sezioni.parole.modificata,
        '2026-11-03T10:00:00.000Z',
      );
    },
  );

  await caso(
    'zaino: sezioni sconosciute intatte, vince la modificata più recente',
    () => {
      const ab = unisciContenuti(a, b);
      assert.deepEqual(ab.sezioni.pyquest, b.sezioni.pyquest);
      const solo = unisciContenuti(a, busta({}));
      assert.deepEqual(solo.sezioni.pyquest, a.sezioni.pyquest);
    },
  );

  await caso(
    'zaino: una sezione di formato più alto non si riscrive mai',
    () => {
      // `futura` di formato 2 vince anche se più vecchia…
      const ab = unisciContenuti(a, b);
      assert.deepEqual(ab.sezioni.futura, b.sezioni.futura);
      // …e lo stesso per una sezione nota di formato più alto del client.
      const nuova = busta({
        parole: sez({ forma: 'nuova' }, '2026-01-01T00:00:00.000Z', 2),
      });
      assert.deepEqual(
        unisciContenuti(a, nuova).sezioni.parole,
        nuova.sezioni.parole,
      );
    },
  );
}

const TESTO_NOTA = 'nota di prova segreta';

async function dispositivo(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  const errori = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await apri(page);
  await page.waitForFunction(() => window.__zaino?.stato().supportato);
  await sonda(page, () => window.__quaderno.svuota());
  return { ctx, page, errori };
}

const vive = (page) =>
  sonda(page, () =>
    window.__quaderno
      .quaderno()
      .annotazioni.filter((a) => !a.cancellata)
      .map((a) => `${a.id}|${a.colore}|${a.nota}`)
      .sort(),
  );

const sincronizza = (page) => sonda(page, () => window.__zaino.sincronizza());

async function proveZaino(browser) {
  const A = await dispositivo(browser);
  const B = await dispositivo(browser);
  const ann = {};
  let codice = null;

  await caso(
    'zaino: crea su A → sincronizzato, codice di quattro parole',
    async () => {
      ann.a1 = await sonda(
        A.page,
        (nota) => window.__quaderno.aggiungi(10, 40, 'giallo', nota),
        TESTO_NOTA,
      );
      codice = await sonda(A.page, () => window.__zaino.crea());
      assert.match(codice, /^[a-z]{4,9}(-[a-z]{4,9}){3}$/);
      const st = await sonda(A.page, () => window.__zaino.stato());
      assert.equal(st.fase, 'sincronizzato');
      assert.equal(st.inSospeso, false);
    },
  );

  await caso(
    'zaino: codice sbagliato → inesistente, nessun collegamento',
    async () => {
      const esito = await sonda(B.page, () =>
        window.__zaino.apri('0000-0000-0000-0000-0000'),
      );
      assert.equal(esito, 'inesistente');
      assert.equal(await sonda(B.page, () => window.__zaino.codice()), null);
    },
  );

  await caso(
    'zaino: apri su B (prime quattro lettere, maiuscole) → stesse annotazioni',
    async () => {
      const scritto = codice
        .split('-')
        .map((p) => p.slice(0, 4).toUpperCase())
        .join(' ');
      const esito = await sonda(B.page, (c) => window.__zaino.apri(c), scritto);
      assert.equal(esito, 'aperto');
      assert.deepEqual(await vive(B.page), await vive(A.page));
    },
  );

  await caso(
    'zaino: modifica su A → dopo 5 s parte da sola → compare su B',
    async () => {
      ann.a2 = await sonda(A.page, () =>
        window.__quaderno.aggiungi(60, 80, 'verde'),
      );
      assert.equal(
        await sonda(A.page, () => window.__zaino.stato().inSospeso),
        true,
      );
      await A.page.waitForFunction(
        () => {
          const s = window.__zaino.stato();
          return s.fase === 'sincronizzato' && !s.inSospeso;
        },
        null,
        { timeout: 10000 },
      );
      await sincronizza(B.page);
      assert.ok((await vive(B.page)).some((x) => x.startsWith(ann.a2.id)));
    },
  );

  await caso(
    'zaino: modifiche contemporanee su A e B → unite su tutti e due',
    async () => {
      ann.a3 = await sonda(A.page, () =>
        window.__quaderno.aggiungi(100, 120, 'rosa'),
      );
      ann.b1 = await sonda(B.page, () =>
        window.__quaderno.aggiungi(130, 150, 'azzurro', 'scritta su B'),
      );
      await sincronizza(A.page);
      await sincronizza(B.page); // 412 → rilegge → unisce → scrive
      await sincronizza(A.page);
      const va = await vive(A.page);
      assert.deepEqual(va, await vive(B.page));
      for (const x of [ann.a1, ann.a2, ann.a3, ann.b1])
        assert.ok(
          va.some((v) => v.startsWith(x.id)),
          x.id,
        );
    },
  );

  await caso('zaino: cancellazione su A → sparisce su B', async () => {
    await sonda(A.page, (id) => window.__quaderno.togli(id), ann.a2.id);
    await sincronizza(A.page);
    await sincronizza(B.page);
    assert.ok(!(await vive(B.page)).some((x) => x.startsWith(ann.a2.id)));
  });

  await caso(
    'zaino: il blob sul server non contiene il testo di una nota',
    async () => {
      const id = await sonda(A.page, () => window.__zaino.id());
      assert.match(id, /^[A-Za-z0-9_-]{43}$/);
      const r = await fetch(`${ZAINO}/v1/zaino/${id}`);
      assert.equal(r.status, 200);
      const blob = Buffer.from(await r.arrayBuffer());
      for (const ago of [TESTO_NOTA, 'segreta', codice, 'quaderno'])
        assert.equal(blob.includes(Buffer.from(ago)), false, ago);
    },
  );

  await caso(
    'zaino: una sezione che A non conosce resta sul server dopo un salvataggio di A',
    async () => {
      // Solo B sa che cos'è la sezione `prova`.
      await sonda(B.page, () => {
        localStorage.setItem('pdb:prova', JSON.stringify({ n: 7 }));
        window.__zaino.registraSezione({
          nome: 'prova',
          formato: 1,
          vuota: () => ({ n: 0 }),
          leggi: () =>
            JSON.parse(localStorage.getItem('pdb:prova') ?? '{"n":0}'),
          scrivi: (d) => localStorage.setItem('pdb:prova', JSON.stringify(d)),
          unisci: (a, b) => ({ n: Math.max(a.n, b.n) }),
          iscriviti: () => () => {},
          valida: (x) => (typeof x?.n === 'number' ? x : null),
          svuota: () => localStorage.removeItem('pdb:prova'),
        });
      });
      await sincronizza(B.page);
      // A salva una modifica con la versione vecchia: 412, rilegge, unisce.
      ann.a4 = await sonda(A.page, () =>
        window.__quaderno.aggiungi(160, 180, 'giallo'),
      );
      await A.page.waitForFunction(
        () => {
          const s = window.__zaino.stato();
          return s.fase === 'sincronizzato' && !s.inSospeso;
        },
        null,
        { timeout: 10000 },
      );
      const ultimoA = await sonda(
        A.page,
        () => JSON.parse(localStorage.getItem('pdb:zaino')).ultimo,
      );
      assert.deepEqual(ultimoA.sezioni.prova?.dati, { n: 7 });
      await sonda(B.page, () => localStorage.setItem('pdb:prova', '{"n":0}'));
      await sincronizza(B.page);
      assert.equal(
        await sonda(B.page, () => localStorage.getItem('pdb:prova')),
        '{"n":7}',
      );
      assert.ok((await vive(B.page)).some((x) => x.startsWith(ann.a4.id)));
    },
  );

  await caso(
    'zaino: al ricaricamento B resta collegato e sincronizzato',
    async () => {
      await apri(B.page);
      await B.page.waitForFunction(
        () => window.__zaino.stato().fase === 'sincronizzato',
        null,
        { timeout: 5000 },
      );
      assert.equal(await sonda(B.page, () => window.__zaino.codice()), codice);
    },
  );

  await caso(
    'zaino: cancellato da A → B si ferma e non lo ricrea',
    async () => {
      assert.equal(await sonda(A.page, () => window.__zaino.cancella()), true);
      assert.equal(
        await sonda(A.page, () => window.__zaino.stato().fase),
        'scollegato',
      );
      const st = await sincronizza(B.page);
      assert.equal(st.fase, 'errore');
      assert.equal(st.motivo, 'cancellato');
      await sonda(B.page, () => window.__quaderno.aggiungi(200, 220, 'verde'));
      await B.page.waitForTimeout(6000);
      const id = await sonda(B.page, () => window.__zaino.id());
      assert.equal((await fetch(`${ZAINO}/v1/zaino/${id}`)).status, 404);
    },
  );

  await caso(
    'zaino: esci → niente codice né quaderno nel browser',
    async () => {
      await sonda(B.page, () => window.__zaino.esci());
      const resto = await sonda(B.page, () => [
        localStorage.getItem('pdb:zaino'),
        localStorage.getItem('pdb:quaderno'),
        window.__zaino.stato().fase,
      ]);
      assert.deepEqual(resto, [null, null, 'scollegato']);
    },
  );

  await caso('zaino: nessun errore in pagina', () => {
    assert.deepEqual([...A.errori, ...B.errori], []);
  });

  for (const d of [A, B]) {
    await sonda(d.page, () => {
      window.__quaderno.svuota();
      localStorage.removeItem('pdb:prova');
    });
    await d.ctx.close();
  }
}

/* ------------------------------------------------ pagina /zaino (Q5) */

const istantanea = (page) =>
  sonda(page, () => {
    const o = {};
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      o[k] = localStorage.getItem(k);
    }
    return o;
  });

const PAGINA_ZAINO = `${SERVER}/zaino/`;
const collegato = (page) =>
  page.waitForFunction(
    () =>
      window.__zaino?.codice() &&
      window.__zaino.stato().fase === 'sincronizzato',
  );

/** Le quattro caselle del codice in /zaino, come le scrive lo studente. */
async function scriviParole(page, codice) {
  const parole = codice.split('-');
  for (let i = 0; i < 4; i += 1)
    await page.locator('[data-zaino-parole] input').nth(i).fill(parole[i]);
}

/** Le quattro parole mostrate da `ParoleCodice`, senza i numeri. */
async function paroleMostrate(page) {
  const voci = await page
    .locator('[data-zaino-codice] li')
    .evaluateAll((li) => li.map((x) => x.lastChild.textContent.trim()));
  return voci.join('-');
}

/** Passi 1 e 2 di creazione o cambio codice: avviso, parole; restituisce il codice. */
async function primiPassi(page) {
  await page.check('[data-zaino-capito]');
  await page.click('[data-azione="mostra-parole"]');
  const codice = await paroleMostrate(page);
  await page.click('[data-azione="salvate"]');
  return codice;
}

async function proveZainoPagina(browser) {
  const A = await dispositivo(browser);
  const C = await dispositivo(browser);
  const D = await dispositivo(browser);
  const NOTA = 'nota per la pagina zaino';
  await sonda(
    A.page,
    (n) => window.__quaderno.aggiungi(10, 40, 'giallo', n),
    NOTA,
  );
  await sonda(A.page, () => window.__quaderno.aggiungi(60, 90, 'verde'));
  const codice = await sonda(A.page, () => window.__zaino.crea());
  const nelloZaino = await vive(A.page);
  const quanteSessione = (page) =>
    sonda(page, () => {
      const q = JSON.parse(sessionStorage.getItem('pdb:quaderno') ?? 'null');
      return q ? q.annotazioni.filter((a) => !a.cancellata).length : 0;
    });
  let ripristino = null;

  await caso(
    'zaino: link #codice= → caselle compilate, frammento tolto, «Apri» collega',
    async () => {
      const B = await dispositivo(browser);
      try {
        await B.page.goto(`${PAGINA_ZAINO}#codice=${codice.toUpperCase()}`, {
          waitUntil: 'networkidle',
        });
        await B.page.waitForSelector('[data-zaino-parole]');
        await B.page.waitForFunction(() => location.hash === '');
        const campi = await B.page
          .locator('[data-zaino-parole] input')
          .evaluateAll((c) => c.map((x) => x.value).join('-'));
        assert.equal(campi, codice, 'una parola per casella, forma canonica');
        await B.page.click('[data-azione="apri"]');
        await B.page.waitForSelector('[data-zaino-stato="sincronizzato"]');
        await B.page.waitForTimeout(700); // la scrittura su disco ha 300 ms di ritardo
        assert.equal(
          await sonda(B.page, () => window.__zaino.codice()),
          codice,
        );
        const n = await sonda(
          B.page,
          () =>
            JSON.parse(localStorage.getItem('pdb:quaderno')).annotazioni.length,
        );
        assert.equal(n, nelloZaino.length);
        assert.equal(
          await B.page.locator('[data-zaino-contenuto]').innerText(),
          `Quaderno: ${n} annotazioni`,
        );
        assert.deepEqual(B.errori, []);
      } finally {
        await sonda(B.page, () => window.__zaino.esci());
        await B.ctx.close();
      }
    },
  );

  await caso(
    'zaino: codice sbagliato dalla pagina → messaggio, niente collegamento',
    async () => {
      await D.page.goto(PAGINA_ZAINO, { waitUntil: 'networkidle' });
      await D.page.click('[data-azione="cambia-modulo"]');
      await D.page.fill('[data-zaino-input]', '0000-0000-0000-0000-0000');
      await D.page.check('[data-zaino-temporaneo]');
      await D.page.click('[data-azione="apri"]');
      await D.page.waitForFunction(
        () => document.querySelector('[data-zaino-messaggio]')?.textContent,
      );
      assert.equal(await sonda(D.page, () => window.__zaino.codice()), null);
      assert.equal(
        await sonda(D.page, () =>
          sessionStorage.getItem('pdb:zaino-temporaneo'),
        ),
        null,
        'la scheda non resta in modalità temporanea',
      );
    },
  );

  await caso(
    'zaino: «Non è il mio computer» dalla pagina → localStorage intatto, quaderno in sessionStorage',
    async () => {
      // Una nota nel profilo di D, prima di collegare niente.
      await apri(D.page);
      await sonda(D.page, () =>
        window.__quaderno.aggiungi(100, 130, 'rosa', 'del profilo'),
      );
      await D.page.waitForTimeout(600);
      const prima = await istantanea(D.page);
      assert.ok(prima['pdb:quaderno']);
      await D.page.goto(PAGINA_ZAINO, { waitUntil: 'networkidle' });
      await scriviParole(D.page, codice);
      await D.page.check('[data-zaino-temporaneo]');
      await D.page.click('[data-azione="apri"]');
      await D.page.waitForSelector('[data-zaino-stato="sincronizzato"]');
      await D.page.waitForTimeout(700);
      assert.deepEqual(await istantanea(D.page), prima);
      assert.equal(await quanteSessione(D.page), nelloZaino.length);
      const sessione = await sonda(D.page, () => [
        sessionStorage.getItem('pdb:zaino') !== null,
        sessionStorage.getItem('pdb:zaino-temporaneo'),
      ]);
      assert.deepEqual(sessione, [true, '1']);
      assert.equal(
        await D.page.locator('[data-barra-temporanea]').count(),
        1,
        'la barra sotto la navbar',
      );
      ripristino = prima;
    },
  );

  await caso(
    'zaino: scheda chiusa e riaperta → niente zaino, note del profilo al loro posto',
    async () => {
      const nuova = await D.ctx.newPage();
      await nuova.goto(`${SERVER}${PAGINA}`, { waitUntil: 'networkidle' });
      await nuova.waitForFunction(() => window.__quaderno);
      assert.equal(await sonda(nuova, () => window.__zaino.codice()), null);
      assert.deepEqual(
        await vive(nuova).then((v) => v.map((x) => x.split('|')[2])),
        ['del profilo'],
      );
      await nuova.close();
    },
  );

  await caso(
    'zaino: «Esci» da /zaino in modalità temporanea → note del profilo di nuovo visibili',
    async () => {
      await D.page.click('[data-azione="esci"]');
      await D.page.click('[data-azione="conferma-esci"]');
      await D.page.waitForSelector('[data-azione="inizia-crea"]');
      const resto = await sonda(D.page, () => [
        sessionStorage.getItem('pdb:zaino'),
        sessionStorage.getItem('pdb:quaderno'),
        sessionStorage.getItem('pdb:zaino-temporaneo'),
      ]);
      assert.deepEqual(resto, [null, null, null]);
      assert.deepEqual(await istantanea(D.page), ripristino);
      assert.equal(await D.page.locator('[data-barra-temporanea]').count(), 0);
    },
  );

  await caso(
    'zaino: crea dalla pagina → parola sbagliata segnalata, poi collegato col codice riscritto',
    async () => {
      await D.page.click('[data-azione="inizia-crea"]');
      const creato = await primiPassi(D.page);
      assert.match(creato, /^[a-z]{4,9}(-[a-z]{4,9}){3}$/);
      assert.equal(
        await sonda(D.page, () => window.__zaino.codice()),
        null,
        'niente zaino prima della verifica',
      );
      const sbagliate = creato.split('-');
      sbagliate[2] = sbagliate[2] === 'zzzz' ? 'yyyy' : 'zzzz';
      await scriviParole(D.page, sbagliate.join('-'));
      await D.page.click('[data-azione="crea"]');
      await D.page.waitForSelector('#zaino-parola-errata');
      assert.equal(
        await D.page
          .locator('[data-zaino-parole] input[aria-invalid="true"]')
          .count(),
        1,
      );
      assert.equal(await sonda(D.page, () => window.__zaino.codice()), null);
      // Prime quattro lettere e maiuscole: bastano.
      await scriviParole(
        D.page,
        creato
          .split('-')
          .map((p) => p.slice(0, 4).toUpperCase())
          .join('-'),
      );
      await D.page.click('[data-azione="crea"]');
      await D.page.waitForSelector('[data-zaino-passo="4"]');
      assert.equal(await sonda(D.page, () => window.__zaino.codice()), creato);
      const id = await sonda(D.page, () => window.__zaino.id());
      assert.equal((await fetch(`${ZAINO}/v1/zaino/${id}`)).status, 200);
      await D.page.click('[data-azione="vai-allo-zaino"]');
      await D.page.waitForSelector('[data-azione="cambia"]');
      assert.equal(await sonda(D.page, () => window.__zaino.cancella()), true);
    },
  );

  await caso(
    'zaino: modalità temporanea con il quaderno già in memoria → il quaderno del profilo non passa in sessionStorage',
    async () => {
      await sonda(C.page, () =>
        window.__quaderno.aggiungi(100, 130, 'azzurro', 'del profilo C'),
      );
      await C.page.waitForTimeout(600);
      const prima = await istantanea(C.page);
      const esito = await sonda(
        C.page,
        (c) => window.__zaino.apri(c, { temporaneo: true }),
        codice,
      );
      assert.equal(esito, 'aperto');
      assert.deepEqual(await vive(C.page), nelloZaino);
      await C.page.waitForTimeout(600);
      assert.deepEqual(await istantanea(C.page), prima);
      assert.equal(await quanteSessione(C.page), nelloZaino.length);
      await sonda(C.page, () => window.__zaino.esci());
      assert.deepEqual(
        await vive(C.page).then((v) => v.map((x) => x.split('|')[2])),
        ['del profilo C'],
      );
      assert.deepEqual(await istantanea(C.page), prima);
    },
  );

  let vecchioId = null;
  let nuovoCodice = null;
  await caso(
    'zaino: «Cambia codice» → il vecchio id risponde 404, il nuovo ha le stesse note',
    async () => {
      vecchioId = await sonda(A.page, () => window.__zaino.id());
      await A.page.goto(PAGINA_ZAINO, { waitUntil: 'networkidle' });
      await A.page.waitForSelector('[data-azione="cambia"]');
      await A.page.click('[data-azione="cambia"]');
      nuovoCodice = await primiPassi(A.page);
      assert.equal(
        await sonda(A.page, () => window.__zaino.id()),
        vecchioId,
        'il codice non cambia prima della verifica',
      );
      await scriviParole(A.page, nuovoCodice);
      await A.page.click('[data-azione="conferma-cambia"]');
      await A.page.waitForSelector('[data-zaino-cambiato]');
      assert.match(nuovoCodice, /^[a-z]{4,9}(-[a-z]{4,9}){3}$/);
      assert.notEqual(nuovoCodice, codice);
      assert.equal((await fetch(`${ZAINO}/v1/zaino/${vecchioId}`)).status, 404);
      const nuovoId = await sonda(A.page, () => window.__zaino.id());
      assert.notEqual(nuovoId, vecchioId);
      assert.equal((await fetch(`${ZAINO}/v1/zaino/${nuovoId}`)).status, 200);
      assert.equal(
        await sonda(A.page, () => window.__zaino.codice()),
        nuovoCodice,
      );
      // Un dispositivo nuovo con il codice nuovo trova le stesse note.
      const E = await dispositivo(browser);
      try {
        assert.equal(
          await sonda(E.page, (c) => window.__zaino.apri(c), nuovoCodice),
          'aperto',
        );
        assert.deepEqual(await vive(E.page), nelloZaino);
        // …e con il vecchio non apre più niente.
        await sonda(E.page, () => window.__zaino.esci());
        assert.equal(
          await sonda(E.page, (c) => window.__zaino.apri(c), codice),
          'inesistente',
        );
      } finally {
        await E.ctx.close();
      }
    },
  );

  await caso(
    'zaino: risposta 413 simulata → «zaino pieno» in pagina e pallino sull’icona',
    async () => {
      await A.page.route(`${ZAINO}/**`, (rotta) =>
        rotta.request().method() === 'PUT'
          ? rotta.fulfill({ status: 413, body: 'troppo grande' })
          : rotta.fallback(),
      );
      await apri(A.page);
      await sonda(A.page, () =>
        window.__quaderno.aggiungi(200, 230, 'giallo', 'una in più'),
      );
      await sonda(A.page, () => window.__zaino.sincronizza().catch(() => null));
      const st = await sonda(A.page, () => window.__zaino.stato());
      assert.equal(st.fase, 'errore');
      assert.equal(st.motivo, 'pieno');
      assert.equal(await A.page.locator('[data-pallino]').count(), 1);
      await A.page.goto(PAGINA_ZAINO, { waitUntil: 'networkidle' });
      await A.page.waitForSelector('[data-zaino-motivo="pieno"]');
      assert.match(
        await A.page.locator('[data-zaino-stato]').first().innerText(),
        /pieno/,
      );
      await A.page.unroute(`${ZAINO}/**`);
    },
  );

  await caso('zaino: pagina /zaino senza errori', () => {
    assert.deepEqual([...A.errori, ...C.errori, ...D.errori], []);
  });

  // Pulizia: cancella lo zaino del banco e il quaderno dei dispositivi.
  await sonda(A.page, () => window.__zaino.cancella()).catch(() => null);
  for (const d of [A, C, D]) {
    await sonda(d.page, () => {
      localStorage.clear();
      sessionStorage.clear();
    }).catch(() => null);
    await d.ctx.close();
  }
}

async function main() {
  await proveUnione();
  await proveBuste();
  try {
    const r = await fetch(`${SERVER}${PAGINA}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    console.error(
      `Il server ${SERVER} non risponde su ${PAGINA} (${e.message}): avvia \`npm start\` e riprova.`,
    );
    process.exit(2);
  }
  try {
    await fetch(`${ZAINO}/v1/zaino/x`);
  } catch (e) {
    console.error(
      `Il servizio dello zaino ${ZAINO} non risponde (${e.message}): avvia \`npx wrangler dev\` in servizi/zaino e riprova.`,
    );
    process.exit(2);
  }
  const browser = await chromium.launch(
    process.env.QUADERNO_CHROME
      ? { executablePath: process.env.QUADERNO_CHROME }
      : { channel: 'chrome' },
  );
  try {
    // QUADERNO_SOLO=zaino,pagina-zaino per rilanciare solo alcuni gruppi.
    const gruppi = {
      browser: proveBrowser,
      evidenziatore: proveEvidenziatore,
      note: proveNote,
      quaderno: proveQuaderno,
      zaino: proveZaino,
      'pagina-zaino': proveZainoPagina,
    };
    const scelti = process.env.QUADERNO_SOLO?.split(',') ?? Object.keys(gruppi);
    for (const nome of scelti) await gruppi[nome](browser);
  } finally {
    await browser.close();
  }

  for (const e of esiti)
    console.log(
      `  ${e.ok ? '✓' : '✗'} ${e.nome}${e.ok ? '' : `\n      ${e.errore}`}`,
    );
  const falliti = esiti.filter((e) => !e.ok).length;
  console.log(
    falliti
      ? `${falliti} casi falliti su ${esiti.length}.`
      : `Tutti i ${esiti.length} casi superati.`,
  );
  process.exit(falliti ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
