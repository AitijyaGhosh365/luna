import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR } from '../config';
import { paintGradient, MARK_COLORS } from '../logo';
import { truncate } from '../utils';
import type { Slot } from '../types';

export type SlotRowProps = {
  slot: Slot;
  displayIndex: number;
  indexWidth: number;
  /** full inner width of the list pane */
  width: number;
  /** cells reserved for the name column, tree prefix included */
  nameWidth: number;
  /** cells reserved for the session suffix; 0 hides it */
  idWidth: number;
  active: boolean;
  indent: number;
  moveMode: boolean;
  renameValue: string | null;
  renameSelected: boolean;
};

export const SlotRow = memo<SlotRowProps>(
  ({
    slot,
    displayIndex,
    indexWidth,
    width,
    nameWidth,
    idWidth,
    active,
    indent,
    moveMode,
    renameValue,
    renameSelected,
  }) => {
    const isRenaming = renameValue !== null;
    const dotColor =
      slot.status === 'alive' ? COLOR.alive :
      slot.status === 'dead' ? COLOR.dead :
      COLOR.fresh;
    const cursor = active ? (moveMode ? '↕ ' : '▶ ') : '  ';
    const prefix = indent > 0 ? '└ ' : '';
    const nameCells = Math.max(1, nameWidth - prefix.length);
    const session = `${slot.session.slice(-6)}`;
    const sessionCells = Math.max(0, idWidth - 1);

    const name = isRenaming
      ? truncate(`${renameValue}▌`, nameCells).padEnd(nameCells)
      : truncate(slot.name, nameCells).padEnd(nameCells);

    return (
      <Box width={width} overflow="hidden">
        <Text color={active ? COLOR.title : COLOR.muted} bold wrap="truncate">{cursor}</Text>
        <Text color={COLOR.dim} wrap="truncate">{String(displayIndex).padStart(indexWidth)} </Text>
        <Text color={dotColor} wrap="truncate">● </Text>
        <Text color={COLOR.muted} wrap="truncate">{prefix}</Text>
        {isRenaming && renameSelected ? (
          <Text inverse color={COLOR.active} wrap="truncate">{name}</Text>
        ) : active ? (
          <Text wrap="truncate">{`\x1b[1m${paintGradient(name)}\x1b[22m`}</Text>
        ) : (
          <Text color={MARK_COLORS[(displayIndex - 1) % MARK_COLORS.length]} wrap="truncate">
            {name}
          </Text>
        )}
        {sessionCells > 0 && (
          <Text color={COLOR.muted} wrap="truncate"> {truncate(session, sessionCells).padEnd(sessionCells)}</Text>
        )}
      </Box>
    );
  },
);
