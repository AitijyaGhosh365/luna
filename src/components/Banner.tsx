import React, { memo } from 'react';
import { Box, Text } from 'ink';
import { COLOR, TAGLINE } from '../config';
import { ANSI_COLOR, LOGO_ROWS, RESET, paintGradient } from '../logo';

const MOON = ANSI_COLOR(COLOR.yellow);

const TAGLINE_LINE = `${MOON}☽ ${RESET}${paintGradient(TAGLINE)}${MOON} ☾${RESET}`;

export type BannerProps = {
  compact: boolean;
  width: number;
};

export const Banner = memo<BannerProps>(({ compact, width }) => {
  if (compact) {
    // one physical line, truncated rather than wrapped, so the layout height
    // below it always matches what App reserved for it
    const showTagline = width >= 40;
    const line =
      `${MOON}☽ ${RESET}${paintGradient('LUNA')}${MOON} ☾${RESET}` +
      (showTagline ? `  ${paintGradient(TAGLINE)}` : '');
    return (
      <Box width={width} justifyContent="center" marginBottom={1}>
        <Text wrap="truncate">{line}</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" width={width} alignItems="center" marginBottom={1}>
      {LOGO_ROWS.map((row, i) => (
        <Text key={i}>{row}</Text>
      ))}
      <Text wrap="truncate">{TAGLINE_LINE}</Text>
    </Box>
  );
});
