/**
 * NavbarIconButton — un pulsante icona-solo per la navbar, visualmente
 * gemello del ColorModeToggle: 2rem rotondo, icona, popup al hover con la
 * freccia che punta al pulsante. Ogni pulsante della navbar ha un colore suo
 * (`accent`), chiaro in tema chiaro e scuro in tema scuro.
 */
import React, { type ReactNode } from 'react';
import Link from '@docusaurus/Link';

import styles from './styles.module.css';

/** Il colore del pulsante: token --tt-<colore> di custom.css. */
export type IconButtonAccent = 'giallo' | 'verde' | 'viola' | 'arancio';

interface Props {
  to: string;
  ariaLabel: string;
  tooltip: string;
  /** L'icona da renderizzare (FA, SVG importato, qualsiasi ReactNode). */
  icon: ReactNode;
  accent: IconButtonAccent;
  target?: string;
  rel?: string;
  /** Un pallino di attenzione sull'icona (lo zaino offline o in errore). */
  pallino?: boolean;
}

export default function NavbarIconButton({
  to,
  ariaLabel,
  tooltip,
  icon,
  accent,
  target,
  rel,
  pallino = false,
}: Props): ReactNode {
  return (
    <Link
      to={to}
      target={target}
      rel={rel}
      aria-label={ariaLabel}
      className={`${styles.btn} ${styles[accent]}`}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {pallino && <span className={styles.pallino} data-pallino="" />}
      <span className={styles.tooltip} aria-hidden="true">
        <span className={styles.tooltipGlow} />
        <span className={styles.tooltipText}>{tooltip}</span>
      </span>
    </Link>
  );
}
