import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR } from '../config';
import { truncate } from '../utils';
import { Hints } from './Hints';
import type { Group } from '../types';

export type GroupCardProps = {
  group: Group;
  width: number;
  height: number;
};

export const GroupCard = memo<GroupCardProps>(({ group, width, height }) => {
  const inner = Math.max(8, width - 4);
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={COLOR.border}
      paddingX={1}
      width={width}
      height={height}
      flexShrink={0}
      overflow="hidden"
    >
      <Box width={inner} justifyContent="space-between">
        <Text color={COLOR.active} bold wrap="truncate">
          {group.collapsed ? '▸' : '▾'} {truncate(group.name, Math.max(4, inner - 8))}
        </Text>
        <Box flexShrink={0}>
          <Text color={COLOR.title} wrap="truncate">group</Text>
        </Box>
      </Box>
      <Text> </Text>
      <Box width={inner}>
        <Box width={6} flexShrink={0}>
          <Text color={COLOR.dim}>slots</Text>
        </Box>
        <Text>{group.children.length}</Text>
      </Box>
      <Box width={inner}>
        <Box width={6} flexShrink={0}>
          <Text color={COLOR.dim}>state</Text>
        </Box>
        <Text>{group.collapsed ? 'collapsed' : 'expanded'}</Text>
      </Box>
      <Text wrap="truncate"><Hints text="↵ toggle · r rename · m move" /></Text>
    </Box>
  );
});
