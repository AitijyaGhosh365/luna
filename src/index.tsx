#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import React from 'react';
import { render } from 'ink';
import { App } from './App.js';

// Sessions open as floating tmux popups, and a popup needs a tmux client.
// Running outside tmux (plain `bun run src/index.tsx`) would leave every ↵
// with nowhere to draw, so re-run inside an outer luna tmux session: the
// exact same path `./luna` takes. Inside tmux this block is skipped.
const inTmux = Boolean(process.env.TMUX);
if (!inTmux && process.stdin.isTTY && process.stdout.isTTY && Bun.which('tmux')) {
  const launcher = fileURLToPath(new URL('../luna', import.meta.url));
  const result = Bun.spawnSync({
    cmd: ['bash', launcher, process.env.LUNA_SESSION ?? 'luna'],
    stdio: ['inherit', 'inherit', 'inherit'],
    env: process.env as Record<string, string>,
  });
  process.exit(result.exitCode ?? 0);
}

render(<App />);
