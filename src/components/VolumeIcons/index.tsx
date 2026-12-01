/*
 * Icone dei quattro volumi, da RB Icons (src/components/Icon/icons.ts).
 * Il colore (e quindi i due livelli) deriva da `currentColor`: la VolumeCard
 * lo imposta via `--vol-icon-color` per accent, il segmented control
 * dell'indice lo imposta per accent dal CSS.
 *
 * Sorgente UNICA: usate sia dalle VolumeCard della homepage (size 22) sia dal
 * segmented control di <ChapterIndex> (size 20).
 */

import Icon, { type IconName } from '@site/src/components/Icon';

interface VolumeIconProps {
  size?: number;
}

const volume = (name: IconName) =>
  function VolumeIcon({ size = 22 }: VolumeIconProps) {
    return <Icon name={name} size={size} square />;
  };

export const BracketsCurlyIcon = volume('brackets-curly');
export const CompassDraftingIcon = volume('compass-drafting');
export const DatabaseIcon = volume('database');
export const BookOpenCoverIcon = volume('book-open-cover');
