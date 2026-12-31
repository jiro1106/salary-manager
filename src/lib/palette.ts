/**
 * The Nala category inks. Five light faces, all carrying `--on-color`
 * (the page ink) for every mark on them. A face joins only if `--ink`
 * (#23211e) on it clears 4.5:1. Lowest here is violet at 6.99, so text
 * and icons are safe at any size.
 *
 * These are the one place a hex literal is legitimate: `Category.color`
 * is data, and data has to carry a real value. Everything that renders
 * reads it back through the `--c` custom property.
 */
export const CATEGORY_COLORS = [
  "#FF8FA3", // punch
  "#FFD23F", // zest
  "#A5E34D", // lime
  "#5FD8D3", // aqua
  "#B79BFF", // violet
] as const;

export const PUNCH = CATEGORY_COLORS[0];
export const ZEST = CATEGORY_COLORS[1];
export const LIME = CATEGORY_COLORS[2];
export const AQUA = CATEGORY_COLORS[3];

/**
 * The next ink in the palette's own order that is not already in use, so
 * a fresh category never arrives wearing a colour the reader is already
 * looking at. Keyed on what is in use rather than on the count: delete the
 * middle of three and the count hands out the ink the third still wears.
 * Falls through to the rotation once all five are taken.
 */
export const nextColor = (used: string[]): string =>
  CATEGORY_COLORS.find((c) => !used.includes(c)) ??
  CATEGORY_COLORS[used.length % CATEGORY_COLORS.length];

/**
 * The CSS value that draws a category colour. A theme can stand its own
 * shade in for a palette colour by declaring `--cat-<hex>` in index.css;
 * otherwise the saved colour shows, softened by the theme's --cat-mix.
 */
export const inkOf = (color: string): string =>
  `var(--cat-${color.slice(1).toLowerCase()}, color-mix(in srgb, ${color} var(--cat-mix), white))`;
