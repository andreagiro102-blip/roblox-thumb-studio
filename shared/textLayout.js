/**
 * Size of each line of a title. Used by the drawing engine with measured widths and by the server with estimated ones.
 *
 * `natural` is the width of each line at 100 px, `letters` how many characters it has. With `justify` every line
 * grows to the full width, as on real covers; a much shorter word stops at 1.7 times the smallest line.
 */
export function layoutLines(natural, letters, { fontSize, letterSpacing = 0, lineHeight = 0.94, width, height, justify = false }) {
  const widthOf = (i, size) => (natural[i] * size) / 100 + letterSpacing * Math.max(0, letters[i] - 1);
  let sizes;
  if (justify && natural.length > 1) {
    sizes = natural.map((w, i) => (w > 0 ? ((width - letterSpacing * Math.max(0, letters[i] - 1)) / w) * 100 : fontSize));
    const smallest = Math.min(...sizes);
    sizes = sizes.map((size) => Math.min(size, smallest * 1.7));
  } else {
    const widest = Math.max(0, ...natural.map((_, i) => widthOf(i, fontSize)));
    sizes = natural.map(() => fontSize * Math.min(1, widest > width ? width / widest : 1));
  }
  const total = sizes.reduce((sum, size) => sum + size * lineHeight, 0);
  const k = Math.min(1, total > height ? height / total : 1);
  return sizes.map((size) => Math.max(18, Math.round(size * k)));
}
