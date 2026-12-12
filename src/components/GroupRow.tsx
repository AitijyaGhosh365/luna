import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR } from '../config';
import { MARK_COLORS, paintGradient } from '../logo';
import { truncate } from '../utils';
import type { Group } from '../types';

export type GroupRowProps = {
  group: Group;
  displayIndex: number;
  indexWidth: number;
  width: number;
  active: boolean;
  moveMode: boolean;
  renameValue: string | null;
  renameSelected: boolean;
};

export const GroupRow = memo<GroupRowProps>(
  ({
    group,
    displayIndex,
    indexWidth,
    width,
    active,
    moveMode,
    renameValue,
    renameSelected,
  }) => {
    const isRenaming = renameValue !== null;
    const triangle = group.collapsed ? '▸' : '▾';
    const cursor = active ? (moveMode ? '↕ ' : '▶ ') : '  ';
    const fixed = 2 + indexWidth + 1 + 2;
    const labelCells = Math.max(1, width - fixed - 5);
    const label = isRenaming
      ? truncate(`${renameValue}▌`, labelCells)
      : truncate(group.name, labelCells);

    return (
      <Box width={width} overflow="hidden">
        <Text color={active ? COLOR.title : COLOR.muted} bold wrap="truncate">{cursor}</Text>
        <Text color={COLOR.dim} wrap="truncate">{String(displayIndex).padStart(indexWidth)} </Text>
        <Text color={COLOR.title} bold wrap="truncate">{triangle} </Text>
        {isRenaming && renameSelected ? (
          <Text inverse color={COLOR.title} bold wrap="truncate">{label.padEnd(labelCells)}</Text>
        ) : active ? (
          <Text wrap="truncate">{`\x1b[1m${paintGradient(label.padEnd(labelCells))}\x1b[22m`}</Text>
        ) : (
          <Text color={MARK_COLORS[(displayIndex - 1) % MARK_COLORS.length]} bold wrap="truncate">
            {label.padEnd(labelCells)}
          </Text>
        )}
        <Text color={COLOR.dim} wrap="truncate">{`(${group.children.length})`}</Text>
      </Box>
    );
  },
);
