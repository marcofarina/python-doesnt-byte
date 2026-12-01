import type { CSSProperties } from 'react';
import { DUOTONE } from '@site/src/components/Icon/icons';

/**
 * Icone duotone inline del visualizzatore di algoritmi, dal registro RB Icons
 * (src/components/Icon/icons.ts): due layer (uno tenue di sfondo, uno pieno in
 * primo piano), temabili con `currentColor`.
 *
 * `secondary` è il layer di sfondo (sotto, attenuato); `primary`, se presente,
 * il layer in primo piano a piena opacità. Le icone monotone hanno un solo
 * layer: lì il secondary è disegnato a opacità piena.
 *
 * Da disegnare in RB Icons (F07, residuo): `palette` e `comment-lines`, qui
 * ancora con i tracciati precedenti.
 */

interface IconDef {
  vb: string;
  secondary: string;
  primary?: string;
}

const LOCAL = {
  palette: {
    vb: '0 0 512 512',
    secondary:
      'M0 256c0 141.4 114.6 256 256 256 3.5 0 7.1-.1 10.6-.2 31.8-1.3 53.4-30.1 53.4-62 0-14.5-6.1-28.3-12.1-42-4.3-9.8-8.7-19.7-10.8-29.9-.7-3.2-1-6.5-1-9.9 0-26.5 21.5-48 48-48l97.9 0c36.5 0 69.7-24.8 70.1-61.3 0-.9 0-1.8 0-2.7 0-141.4-114.6-256-256-256S0 114.6 0 256zm128 32a32 32 0 1 1 -64 0 32 32 0 1 1 64 0zm32-128a32 32 0 1 1 -64 0 32 32 0 1 1 64 0zM288 96a32 32 0 1 1 -64 0 32 32 0 1 1 64 0zm128 64a32 32 0 1 1 -64 0 32 32 0 1 1 64 0z',
    primary:
      'M224 96a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zm-96 32a32 32 0 1 1 0 64 32 32 0 1 1 0-64zM96 256a32 32 0 1 1 0 64 32 32 0 1 1 0-64zM384 128a32 32 0 1 1 0 64 32 32 0 1 1 0-64z',
  },
  'comment-lines': {
    vb: '0 0 512 512',
    secondary:
      'M0 240c0 54.3 19.2 104.3 51.6 144.5L2.8 476.8c-4.8 9-3.3 20 3.6 27.5s17.8 9.8 27.1 5.8l118.4-50.7c31.8 13.3 67.1 20.7 104.1 20.7 141.4 0 256-107.5 256-240S397.4 0 256 0 0 107.5 0 240zm128-40c0-13.3 10.7-24 24-24l208 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-208 0c-13.3 0-24-10.7-24-24zm0 96c0-13.3 10.7-24 24-24l112 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-112 0c-13.3 0-24-10.7-24-24z',
    primary:
      'M128 200c0-13.3 10.7-24 24-24l208 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-208 0c-13.3 0-24-10.7-24-24zm0 96c0-13.3 10.7-24 24-24l112 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-112 0c-13.3 0-24-10.7-24-24z',
  },
} satisfies Record<string, IconDef>;

/** Nome usato nel visualizzatore → nome nel registro RB. */
const RB = {
  play: 'play',
  pause: 'pause',
  'backward-step': 'backward-step',
  'forward-step': 'forward-step',
  'rotate-left': 'circle-arrow-rotate-left',
  shuffle: 'shuffle',
  'book-open': 'book-open',
  flask: 'flask',
  code: 'code',
  copy: 'copy',
  check: 'circle-check',
} as const;

export type IconName = keyof typeof RB | keyof typeof LOCAL;

function definizione(name: IconName): IconDef {
  if (name in LOCAL) return LOCAL[name as keyof typeof LOCAL];
  const g = DUOTONE[RB[name as keyof typeof RB]];
  return { vb: g.vb, secondary: g.s, primary: g.p || undefined };
}

interface IconProps {
  name: IconName;
  className?: string;
  style?: CSSProperties;
}

export default function Icon({ name, className, style }: IconProps) {
  const def: IconDef = definizione(name);
  return (
    <svg
      className={className}
      style={style}
      viewBox={def.vb}
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={def.secondary}
        opacity={def.primary ? 'var(--alg-icon-secondary, 0.4)' : 1}
      />
      {def.primary && <path d={def.primary} />}
    </svg>
  );
}
