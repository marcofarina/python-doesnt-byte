import type { ReactNode } from 'react';
import Icon from '@site/src/components/Icon';
import styles from './styles.module.css';

interface EpigraphProps {
  /** Attribuzione mostrata nel chip mono (es. "Grace Hopper"). */
  author?: ReactNode;
  /**
   * Testo della citazione. Accetta markdown/JSX: usa `**grassetto**` per
   * evidenziare la frase chiave (rendering in colore "strong").
   */
  children: ReactNode;
}

/**
 * Epigrafe — citazione d'apertura capitolo in stile "beam card":
 * bordo a fascio di luce animato, watermark a virgolette e attribuzione
 * come chip mono. Theme-aware tramite le variabili --at-* del tema
 * Atmospheric. Va inserita subito dopo l'`# H1` del capitolo.
 */
export default function Epigraph({ author, children }: EpigraphProps) {
  return (
    <figure className={styles.figure}>
      <div className={styles.inner}>
        <span className={styles.mark} aria-hidden="true">
          “
        </span>

        <blockquote className={styles.quote}>{children}</blockquote>

        {author && (
          <figcaption className={styles.author}>
            <Icon
              name="pen-nib"
              size={13}
              square
              className={styles.authorIcon}
            />
            {author}
          </figcaption>
        )}
      </div>
    </figure>
  );
}
