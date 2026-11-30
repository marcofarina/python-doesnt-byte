import React, { type CSSProperties } from 'react';
import { DUOTONE, type IconName } from './icons';

export type { IconName };

interface IconProps {
  name: IconName;
  /** altezza (px o stringa con unità, es. `1em`); la larghezza segue le proporzioni del viewBox */
  size?: number | string;
  /** colore del glifo (default: currentColor del contenitore) */
  color?: string;
  /** opacità del layer secondario nei glifi duotone (default 0.4) */
  secondaryOpacity?: number;
  /** glifo monotono reso con l'opacità del secondario (es. stella vuota) */
  dim?: boolean;
  /** casella quadrata `size`×`size` con il glifo adattato (come nelle icone dei volumi) */
  square?: boolean;
  /** nessuno stile in linea di layout: lo decidono le classi (usato da <InlineIcon>) */
  bare?: boolean;
  /** se valorizzato rende l'icona accessibile con un <title> */
  title?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * Vedi src/components/Icon/icons.ts per il registro dei glifi.
 */
export default function Icon({
  name,
  size = 22,
  color = 'currentColor',
  secondaryOpacity = 0.4,
  dim = false,
  square = false,
  bare = false,
  title,
  style,
  className,
}: IconProps): React.JSX.Element | null {
  const g = DUOTONE[name];
  if (!g) return null;

  const [, , vw, vh] = g.vb.split(' ').map(Number);
  const unit = typeof size === 'number' ? 'px' : size.replace(/^[\d.]+/, '');
  const h = typeof size === 'number' ? size : parseFloat(size);
  const height = size;
  const width = square
    ? size
    : typeof size === 'number'
      ? size * (vw / vh)
      : `${h * (vw / vh)}${unit}`;

  // Glifo a layer singolo (primario vuoto) o brand: il secondario è la sagoma
  // intera e va reso pieno; altrimenti applica l'opacità duotone.
  const single = !dim && (g.brand || !g.p);

  return (
    <svg
      width={width}
      height={height}
      viewBox={g.vb}
      fill="none"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      style={
        bare
          ? { color, ...style }
          : { color, display: 'block', flexShrink: 0, ...style }
      }
      className={className}
    >
      {title && <title>{title}</title>}
      {g.s && (
        <path
          d={g.s}
          fill="currentColor"
          opacity={single ? 1 : secondaryOpacity}
        />
      )}
      {g.p && <path d={g.p} fill="currentColor" />}
    </svg>
  );
}

interface InlineIconProps {
  icon: IconName;
  className?: string;
  style?: CSSProperties;
  title?: string;
  /** monotono reso con l'opacità del secondario (es. stella vuota) */
  dim?: boolean;
  'aria-hidden'?: boolean | 'true' | 'false';
}

/**
 * Icona in linea con il testo: alta quanto il corpo del carattere (1em) e
 * allineata alla linea di base, come le icone dei pulsanti e delle etichette.
 */
export function InlineIcon({
  icon,
  className,
  style,
  title,
  dim,
}: InlineIconProps): React.JSX.Element | null {
  return (
    <Icon
      name={icon}
      size="1em"
      dim={dim}
      title={title}
      bare
      className={className ? `rb-inline ${className}` : 'rb-inline'}
      style={style}
    />
  );
}
