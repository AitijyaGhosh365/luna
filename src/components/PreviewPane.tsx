import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR } from '../config';
import { paintGradient } from '../logo';
import type { Status } from '../types';

export type PreviewPaneProps = {
  lines: string[] | null;
  /** cells inside the border */
  width: number;
  /** total height, border and header included */
  height: number;
  status: Status;
};

const EMPTY: Record<Status, string> = {
  alive: 'no output yet',
  fresh: 'open this slot to start a session',
  dead: 'session ended — ↵ restarts it',
};

export const PreviewPane = memo<PreviewPaneProps>(
  ({ lines, width, height, status }) => {
    const inner = Math.max(4, width - 4);
    const bodyRows = Math.max(1, height - 3);
    const all = lines ?? [];
    const start = Math.max(0, all.length - bodyRows);
    const visible = all.slice(start);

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
          <Text color={COLOR.dim} bold wrap="truncate">▍ preview</Text>
          <Box flexShrink={0}>
            <Text color={COLOR.muted}>
              {all.length === 0
                ? ''
                : all.length <= bodyRows
                  ? `${all.length} lines`
                  : `${start + 1}–${all.length}`}
            </Text>
          </Box>
        </Box>
        {visible.length > 0 ? (
          visible.map((line, i) => (
            <Text key={i} wrap="truncate">{line.length > 0 ? line : ' '}</Text>
          ))
        ) : (
          <Text wrap="truncate">{paintGradient(EMPTY[status])}</Text>
        )}
      </Box>
    );
  },
);
