import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import PyRunner from '@site/src/theme/PyRunner';
import SQLRunner from '@site/src/theme/SQLRunner';
import Algorithm from '@site/src/components/Algorithm';
import { OPEN_SEARCH_EVENT } from '@site/src/lib/events';
import Icon from '@site/src/components/Icon';
import styles from './styles.module.css';

interface Feature {
  kicker: string;
  title: string;
  desc: string;
  icon: ReactNode;
  demo: ReactNode;
}

/* Icone delle tab: RB Icons (primario currentColor + secondario opacity .4). Il colore e l'animazione hover arrivano dalla
 * classe passata da fuori (vedi .icon* in styles). */
function PlayDuotone({ className }: { className?: string }) {
  return <Icon name="circle-play" size={24} square className={className} />;
}

function TableDuotone({ className }: { className?: string }) {
  return <Icon name="table" size={24} square className={className} />;
}

function ChartDuotone({ className }: { className?: string }) {
  return <Icon name="chart-simple" size={24} square className={className} />;
}

function SearchDuotone({ className }: { className?: string }) {
  return (
    <Icon name="magnifying-glass" size={24} square className={className} />
  );
}

/* Icone duotone (RB Icons) per il blocco «E molto altro ancora».
 * Primario currentColor + secondario opacity .4: il colore deriva dal
 * contenitore di ciascuna voce. */
function RouteDuotone() {
  return <Icon name="route" size={22} square />;
}

function WandDuotone() {
  return <Icon name="magic-wand" size={22} square />;
}

function LinkSwapDuotone() {
  return <Icon name="arrow-right-arrow-left" size={22} square />;
}

const HERO_CODE = `# Cambia il numero, ripremi Run
righe = 7
for i in range(1, righe + 1):
    spazi = " " * (righe - i)
    stelle = "*" * (2 * i - 1)
    print(spazi + stelle)
`;

const SQL_DEMO = `-- Modifica la query e ripremi Run
SELECT a.nome, COUNT(*) AS prestiti
FROM prestiti p
JOIN libri l   ON l.id = p.libro_id
JOIN autori a  ON a.id = l.autore_id
GROUP BY a.nome
ORDER BY prestiti DESC
LIMIT 3;
`;

const FEATURES: Feature[] = [
  {
    kicker: '01',
    title: 'Esempi vivi',
    desc: 'Ogni snippet gira nella pagina. Modificalo, sperimenta, rompi qualcosa: il libro risponde.',
    icon: <PlayDuotone className={styles.iconPlay} />,
    demo: <PyRunner code={HERO_CODE} title="piramide.py" />,
  },
  {
    kicker: '02',
    title: 'Database dal vivo',
    desc: 'Interroghi un vero SQLite nel browser. Zero installazioni: scrivi SQL e vedi le righe.',
    icon: <TableDuotone className={styles.iconData} />,
    demo: (
      <SQLRunner
        code={SQL_DEMO}
        dataset="archivista/biblioteca"
        title="biblioteca.sql"
        runOnMount
        maxLines={10}
      />
    ),
  },
  {
    kicker: '03',
    title: 'Algoritmi animati',
    desc: 'Ordinamento e ricerca: visualizzazioni interattive per vedere ogni passo.',
    icon: <ChartDuotone className={styles.iconAlgo} />,
    demo: <Algorithm name="bubble-sort" mode="study" shuffle={6} />,
  },
  {
    kicker: '04',
    title: 'Cerca, non sfogliare',
    desc: 'Trova subito un concetto, una definizione, un esempio. Senza indice analitico né rilegatura.',
    icon: <SearchDuotone className={styles.iconSearch} />,
    demo: (
      <div className={styles.searchPromo}>
        <button
          type="button"
          className={styles.searchField}
          onClick={() =>
            window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT))
          }
        >
          <SearchDuotone />
          <span className={styles.searchFieldText}>
            Cerca una funzione, un concetto, un esempio…
          </span>
          <span className={styles.fakeKbd}>⌘K</span>
        </button>
        <p className={styles.searchPromoNote}>
          Risultati istantanei con anteprima del contesto e scorciatoia da
          tastiera. Niente indice analitico da impaginare.
        </p>
      </div>
    ),
  },
];

interface MoreItem {
  icon: ReactNode;
  title: string;
  desc: string;
  /* Il colore vive nel CSS (classi more_*) con varianti light/dark. */
  accent: 'blue' | 'violet' | 'teal';
}

const MORE: MoreItem[] = [
  {
    icon: <RouteDuotone />,
    title: 'Percorsi adattivi',
    desc: 'Il libro si rimodella sul tuo indirizzo: Informatica, Liceo Scienze Applicate o ITS.',
    accent: 'blue',
  },
  {
    icon: <WandDuotone />,
    title: 'Spiegamelo facile',
    desc: 'Copi un prompt pronto — o lo mandi al tuo LLM preferito — per farti rispiegare codice ed errori a parole tue.',
    accent: 'violet',
  },
  {
    icon: <LinkSwapDuotone />,
    title: 'Esercizi e teoria, collegati',
    desc: 'Ogni esercizio indica la lezione da cui nasce; ogni lezione indica come allenarti.',
    accent: 'teal',
  },
];

interface CardProps {
  feature: Feature;
  index: number;
  active: boolean;
  onSelect: () => void;
  panelId: string;
  innerRef: (node: HTMLButtonElement | null) => void;
}

function SpotlightCard({
  feature,
  active,
  onSelect,
  panelId,
  innerRef,
}: CardProps) {
  const ref = useRef<HTMLButtonElement>(null);
  function onMove(e: React.MouseEvent<HTMLButtonElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--at-mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--at-my', `${e.clientY - r.top}px`);
  }
  return (
    <button
      ref={(node) => {
        ref.current = node;
        innerRef(node);
      }}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={active ? 0 : -1}
      onMouseMove={onMove}
      onClick={onSelect}
      className={clsx(styles.card, active && styles.cardActive)}
    >
      <div className={styles.iconBox}>{feature.icon}</div>
      <div className={styles.body}>
        <div className={styles.kicker}>{feature.kicker}</div>
        <Heading as="h3" className={styles.cardTitle}>
          {feature.title}
        </Heading>
        <p className={styles.cardDesc}>{feature.desc}</p>
      </div>
      <span className={styles.cardArrow} aria-hidden="true">
        {active ? '▾' : '→'}
      </span>
    </button>
  );
}

export default function BentoFeatures() {
  const [active, setActive] = useState(0);
  const panelId = 'bento-demo-panel';

  /* --- Carosello mobile (≤560px) ---
   * Sotto i 560px le card diventano una riga a scroll-snap orizzontale. Per non
   * ri-eseguire i demo pesanti (PyRunner/SQLRunner/Algorithm) a ogni swipe,
   * l'`active` si aggiorna SOLO a scorrimento assestato (scroll + debounce),
   * mai durante il movimento. Tap/freccia/dot scrollano la card in posizione
   * via `goTo`: lo scroll fluido che ne segue fa ricalcolare lo stesso indice a
   * fine corsa (setActive idempotente), quindi non serve nessun flag. */
  const gridRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollTimer = useRef<ReturnType<typeof setTimeout>>();

  const isCarousel = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 560px)').matches;
  const prefersReduced = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function goTo(i: number) {
    setActive(i);
    const grid = gridRef.current;
    const el = cardRefs.current[i];
    if (!isCarousel() || !grid || !el) return;
    const gridRect = grid.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const delta = elRect.left - gridRect.left;
    grid.scrollTo({
      left: grid.scrollLeft + delta,
      behavior: prefersReduced() ? 'auto' : 'smooth',
    });
  }

  function onScroll() {
    if (!isCarousel()) return;
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const grid = gridRef.current;
      if (!grid) return;
      const gridRect = grid.getBoundingClientRect();
      const center = gridRect.left + gridRect.width / 2;
      let nearest = 0;
      let best = Infinity;
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(r.left + r.width / 2 - center);
        if (dist < best) {
          best = dist;
          nearest = i;
        }
      });
      setActive(nearest);
    }, 120);
  }

  useEffect(() => () => clearTimeout(scrollTimer.current), []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo((active + 1) % FEATURES.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo((active - 1 + FEATURES.length) % FEATURES.length);
    }
  }

  return (
    <section className={styles.wrap}>
      <div className={styles.head}>
        <Heading as="h2" className={`${styles.title} at-grad-text`}>
          Pensato per imparare facendo.
        </Heading>
        <p className={styles.subtitle}>
          Cose che un libro di testo, sulla carta, non può fare.
        </p>
      </div>
      <div
        ref={gridRef}
        className={styles.grid}
        role="tablist"
        aria-label="Pilastri del libro"
        onKeyDown={onKeyDown}
        onScroll={onScroll}
      >
        {FEATURES.map((f, i) => (
          <SpotlightCard
            key={f.kicker}
            feature={f}
            index={i}
            active={i === active}
            onSelect={() => goTo(i)}
            panelId={panelId}
            innerRef={(node) => {
              cardRefs.current[i] = node;
            }}
          />
        ))}
      </div>
      <div className={styles.dots} aria-hidden="true">
        {FEATURES.map((f, i) => (
          <button
            key={f.kicker}
            type="button"
            tabIndex={-1}
            className={clsx(styles.dot, i === active && styles.dotActive)}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
      <div
        id={panelId}
        role="tabpanel"
        aria-label={FEATURES[active].title}
        className={styles.demoPanel}
      >
        <div key={active} className={styles.demoSlot}>
          {FEATURES[active].demo}
        </div>
      </div>

      <div className={styles.more}>
        <div className={styles.moreHead}>E molto altro ancora…</div>
        <ul className={styles.moreGrid}>
          {MORE.map((m) => (
            <li
              key={m.title}
              className={clsx(styles.moreItem, styles[`more_${m.accent}`])}
            >
              <span className={styles.moreIcon}>{m.icon}</span>
              <div className={styles.moreBody}>
                <div className={styles.moreItemTitle}>{m.title}</div>
                <p className={styles.moreItemDesc}>{m.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
