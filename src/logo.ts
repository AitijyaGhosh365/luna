import pkg from '../package.json';

/**
 * The banner mark: the LUNA wordmark in the 2-row half-block font, colored
 * with a per-cell violet → teal gradient, and the version underneath.
 */

export const RESET = '\x1b[39m';

const WORD_MARK = [
  '█    █  █ ██ █ ▄▀▀▄',
  '█▄▄  █▄▄█ █ ██ █▀▀█',
];

export const MARK_COLORS = ['#c084fc', '#818cf8', '#38bdf8', '#2dd4bf'];
const WORD_STOPS = MARK_COLORS;
const VERSION_COLOR = '#7a7a86';

type Cell = { ch: string; color?: string };

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const ANSI_COLOR = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return `\x1b[38;2;${r};${g};${b}m`;
};

const stops = WORD_STOPS.map(rgb);

/** Sample the wordmark gradient at t ∈ [0, 1]. */
const gradient = (t: number): string => {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const a = stops[i]!;
  const b = stops[i + 1]!;
  const mix = (x: number, y: number) => Math.round(x + (y - x) * f);
  return `\x1b[38;2;${mix(a[0], b[0])};${mix(a[1], b[1])};${mix(a[2], b[2])}m`;
};

export const LOGO_WIDTH = WORD_MARK[0]!.length;
export const LOGO_HEIGHT = WORD_MARK.length + 1; // wordmark + version

const grid: Cell[][] = WORD_MARK.map((row, y) =>
  [...row].map((ch, x) =>
    ch === ' ' ? { ch } : { ch, color: gradient(x / (LOGO_WIDTH - 1) + y * 0.06) },
  ),
);

const version = `v${pkg.version}`;
const versionRow: Cell[] = Array.from({ length: LOGO_WIDTH }, () => ({ ch: ' ' }));
const versionStart = Math.max(0, Math.floor((LOGO_WIDTH - version.length) / 2));
for (const [i, ch] of [...version].entries()) {
  if (versionStart + i < LOGO_WIDTH) {
    versionRow[versionStart + i] = { ch, color: ANSI_COLOR(VERSION_COLOR) };
  }
}
grid.push(versionRow);

export const LOGO_ROWS = grid.map((row) =>
  row.map((cell) => (cell.color ? `${cell.color}${cell.ch}${RESET}` : cell.ch)).join(''),
);

/** Per-character gradient over arbitrary text, using the mark's palette. */
export const paintGradient = (text: string): string =>
  [...text]
    .map((ch, i) =>
      ch === ' '
        ? ' '
        : `${gradient(text.length <= 1 ? 0 : i / (text.length - 1))}${ch}${RESET}`,
    )
    .join('');
