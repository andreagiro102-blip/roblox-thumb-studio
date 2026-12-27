/** Fonts of titles and badges, shipped with the studio: a cover must not change look without a connection. */
export const TITLE_FONTS = ['Lilita One', 'Titan One', 'Fredoka', 'Bangers', 'Luckiest Guy', 'Bungee', 'Montserrat', 'Rubik', 'Oswald', 'Creepster', 'Russo One'];

let loading = null;
/** A canvas never waits for a font: it silently uses another one. Call this before drawing text. */
export function ensureFonts() {
  loading ||= Promise.all(TITLE_FONTS.map((name) => document.fonts.load(`900 40px "${name}"`, 'AÀé')).map((p) => p.catch(() => [])));
  return loading;
}
