import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR } from '../config';
import { formatCreated, shortPath, truncate } from '../utils';
import { Hints } from './Hints';
import type { Info, Status } from '../types';

export type InfoCardProps = {
  focusedName: string;
  focusedStatus: Status;
  dotColor: string;
  info: Info | null;
  /** outer width, border included */
  width: number;
  height: number;
};

const LABEL_W = 6;

const STATUS_LABEL: Record<Status, string> = {
  fresh: '● fresh',
  alive: '● alive',
  dead: '● dead',
};

const HINTS: Record<Status, [string, string]> = {
  fresh: ['not opened yet', '↵  start a session'],
  alive: ['loading…', 'reading pane state'],
  dead: ['session ended', '↵  start it again'],
};

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <>
    <Box width={LABEL_W} flexShrink={0}>
      <Text color={COLOR.dim} wrap="truncate">{label}</Text>
    </Box>
    {children}
  </>
);

export const InfoCard = memo<InfoCardProps>(
  ({ focusedName, focusedStatus, dotColor, info, width, height }) => {
    const inner = Math.max(8, width - 4);
    const statusText = STATUS_LABEL[focusedStatus];
    const name = truncate(focusedName, Math.max(4, inner - statusText.length - 2));
    const valueW = Math.max(4, inner - LABEL_W);
    const [hint, hint2] = HINTS[focusedStatus];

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
          <Text color={COLOR.active} bold wrap="truncate">{name}</Text>
          <Box flexShrink={0}>
            <Text color={dotColor} wrap="truncate">{statusText}</Text>
          </Box>
        </Box>
        <Text> </Text>
        {info ? (
          <>
            <Box width={inner}>
              <Field label="cwd">
                <Text wrap="truncate">{shortPath(info.cwd, valueW)}</Text>
              </Field>
            </Box>
            <Box width={inner}>
              <Field label="cmd">
                <Text wrap="truncate">{truncate(info.cmd, valueW)}</Text>
              </Field>
            </Box>
            <Box width={inner}>
              <Field label="since">
                <Text wrap="truncate">{truncate(formatCreated(info.created), valueW)}</Text>
              </Field>
            </Box>
          </>
        ) : (
          <>
            <Text color={COLOR.dim} wrap="truncate">{hint}</Text>
            {focusedStatus === 'alive' ? (
              <Text color={COLOR.muted} wrap="truncate">{hint2}</Text>
            ) : (
              <Text wrap="truncate"><Hints text={hint2} /></Text>
            )}
            <Text> </Text>
          </>
        )}
      </Box>
    );
  },
);
