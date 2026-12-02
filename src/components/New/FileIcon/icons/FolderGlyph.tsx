import type { FC } from 'react';

interface FolderGlyphProps {
  size: number;
}

/*
 * Both blues are kept as design values until the design system names a folder
 * token. The back must not follow `--stroke-gradient-1`: that is the brand
 * gradient, which themes recolour (red in some), and the folder then splits
 * into a red back behind the fixed blue front.
 */
const FOLDER_BACK = '#5976E9';
const FOLDER_FRONT = '#80A1F4';

/**
 * The 2.0 folder glyph: a blue back with its tab behind a lighter front panel.
 * Design system 2.0
 *
 * Inlined rather than imported as an SVG asset so it renders at any `size`
 * without an asset loader.
 *
 * @param size - Width and height in px
 */
export const FolderGlyph: FC<FolderGlyphProps> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M2.8 3.25H7.48L9.28 5.05H17.2C17.6774 5.05 18.1352 5.23964 18.4728 5.57721C18.8104 5.91477 19 6.37261 19 6.85V15.4C19 15.8774 18.8104 16.3352 18.4728 16.6728C18.1352 17.0104 17.6774 17.2 17.2 17.2H2.8C2.32261 17.2 1.86477 17.0104 1.52721 16.6728C1.18964 16.3352 1 15.8774 1 15.4V5.05C1 4.57261 1.18964 4.11477 1.52721 3.77721C1.86477 3.43964 2.32261 3.25 2.8 3.25Z"
      fill={FOLDER_BACK}
    />
    <path
      d="M2.8 7.29999H17.2C17.6774 7.29999 18.1352 7.48963 18.4728 7.8272C18.8104 8.16476 19 8.6226 19 9.09999V15.4C19 15.8774 18.8104 16.3352 18.4728 16.6728C18.1352 17.0103 17.6774 17.2 17.2 17.2H2.8C2.32261 17.2 1.86477 17.0103 1.52721 16.6728C1.18964 16.3352 1 15.8774 1 15.4V9.09999C1 8.6226 1.18964 8.16476 1.52721 7.8272C1.86477 7.48963 2.32261 7.29999 2.8 7.29999Z"
      fill={FOLDER_FRONT}
    />
  </svg>
);
