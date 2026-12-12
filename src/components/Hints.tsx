import React, { memo } from 'react';
import { Text } from 'ink';
import { ANSI_COLOR, MARK_COLORS, RESET } from '../logo';

const MUTED = ANSI_COLOR('#4b5563');

export type HintsProps = {
  /** e.g. "↑↓ nav · a add · ↵ open" */
  text: string;
};

/**
 * Renders an instruction line in the mark's palette: each ` · `-separated
 * segment gets the next gradient color (key bold, description regular),
 * so the whole strip reads colored instead of grey with a few tints.
 */
export const Hints = memo<HintsProps>(({ text }) => {
  const line = text
    .split(' · ')
    .map((part, i) => {
      const color = ANSI_COLOR(MARK_COLORS[i % MARK_COLORS.length]!);
      const split = part.indexOf(' ');
      const key = split === -1 ? part : part.slice(0, split);
      const rest = split === -1 ? '' : part.slice(split);
      return `${color}\x1b[1m${key}\x1b[22m${rest}${RESET}`;
    })
    .join(`${MUTED} · ${RESET}`);

  return <Text wrap="truncate">{line}</Text>;
});
