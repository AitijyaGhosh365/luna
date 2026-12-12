import React, { useEffect, useState } from 'react';
import { Box, Text, useApp, useInput, useStdout } from 'ink';
import type { Key } from 'ink';

import {
  COLOR,
  HELP_FULL,
  HELP_MID,
  HELP_SHORT,
  LAYOUT,
  REFRESH_INTERVAL_MS,
} from './config';
import { ANSI_COLOR, LOGO_HEIGHT, LOGO_WIDTH, MARK_COLORS, RESET, paintGradient } from './logo';
import { pickRandom, sessionId, truncate, uniqueGroupName, uniqueName } from './utils';
import {
  buildInlineScript,
  buildScript,
  buildSetupScript,
  checkAlive,
  hasTmuxClient,
  openTerminalWindow,
  eqInfo,
  eqSnapshot,
  fetchInfo,
  fetchPreview,
} from './tmux';
import {
  addSlotAt,
  collapseAll,
  collectGroupNames,
  collectSlotNames,
  findFlatIndex,
  flatten,
  moveDown,
  moveUp,
  removeAtPath,
  setAtPath,
} from './tree';
import type { Group, Info, Item, Path, Slot, Snapshot, Status } from './types';

import { Banner } from './components/Banner';
import { SlotRow } from './components/SlotRow';
import { GroupRow } from './components/GroupRow';
import { InfoCard } from './components/InfoCard';
import { GroupCard } from './components/GroupCard';
import { Hints } from './components/Hints';
import { PreviewPane } from './components/PreviewPane';

const KeyListener: React.FC<{ handler: (input: string, key: Key) => void }> = ({
  handler,
}) => {
  useInput(handler);
  return null;
};

export const App: React.FC = () => {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const [inputSuspended, setInputSuspended] = useState(false);
  const [dims, setDims] = useState(() => ({
    cols: stdout.columns || 80,
    rows: stdout.rows || 24,
  }));
  const [items, setItems] = useState<Item[]>(() =>
    pickRandom(3).map((name) => ({
      kind: 'slot' as const,
      name,
      session: sessionId(),
      status: 'fresh' as Status,
    })),
  );
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [renameInput, setRenameInput] = useState<string | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [preview, setPreview] = useState<Snapshot | null>(null);
  const [digitBuffer, setDigitBuffer] = useState<number | null>(null);
  const [awaitingDigit, setAwaitingDigit] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [renameSelected, setRenameSelected] = useState(false);

  const flat = flatten(items);
  const focusedEntry = flat[Math.min(selected, flat.length - 1)] ?? flat[0]!;
  const focusedPath = focusedEntry.path;
  const focusedSlot = focusedEntry.kind === 'slot' ? focusedEntry.slot : null;

  useEffect(() => {
    const sync = () => {
      const next = { cols: stdout.columns || 80, rows: stdout.rows || 24 };
      setDims((prev) =>
        prev.cols === next.cols && prev.rows === next.rows ? prev : next,
      );
    };
    stdout.on('resize', sync);
    // Bun doesn't always emit 'resize' on a tmux/pty resize; poll as a fallback.
    const id = setInterval(sync, 500);
    return () => {
      stdout.off('resize', sync);
      clearInterval(id);
    };
  }, [stdout]);

  const cols = dims.cols > 0 ? dims.cols : 80;
  const rows = dims.rows > 0 ? dims.rows : 24;

  const innerW = Math.max(8, cols - LAYOUT.outerPad * 2);
  const innerH = Math.max(4, rows - LAYOUT.outerPad * 2);

  const bigBanner =
    rows >= LAYOUT.bigBannerMinRows && innerW >= LOGO_WIDTH + 2;
  // drop chrome before the panes when the window gets short
  const bannerBlock = bigBanner ? LOGO_HEIGHT + 2 : innerH >= 8 ? 2 : 0;
  const showHelp = innerH >= 12;
  const showStatus = innerH >= 14;
  const barBlock = (showHelp ? 1 : 0) + (showStatus ? 1 : 0);
  const panesH = Math.max(3, innerH - bannerBlock - barBlock);

  const showSide = innerW >= LAYOUT.sidePanelMinCols;
  const gap = showSide ? LAYOUT.panelGap : 0;
  const leftW = showSide
    ? Math.max(30, Math.floor((innerW - gap) * LAYOUT.listShare))
    : innerW;
  const rightW = showSide ? innerW - gap - leftW : 0;

  const listInner = Math.max(1, leftW - 4);
  const listBody = Math.max(1, panesH - 3);

  const scrolling = flat.length > listBody;
  const cap = Math.max(1, listBody - (scrolling ? 2 : 0));
  const half = Math.floor(cap / 2);
  let slotStart: number;
  if (flat.length <= cap) {
    slotStart = 0;
  } else if (selected <= half) {
    slotStart = 0;
  } else if (selected >= flat.length - (cap - half)) {
    slotStart = flat.length - cap;
  } else {
    slotStart = selected - half;
  }
  slotStart = Math.max(0, Math.min(slotStart, flat.length - cap));
  const slotEnd = Math.min(flat.length, slotStart + cap);
  const slotsAbove = slotStart;
  const slotsBelow = flat.length - slotEnd;

  const indexWidth = String(Math.max(1, flat.length)).length;
  const rowFixed = 2 + indexWidth + 1 + 2;
  const avail = Math.max(1, listInner - rowFixed);
  const hasIdColumn = avail >= 22;
  const nameWidth = hasIdColumn ? Math.min(26, Math.max(8, avail - 9)) : avail;
  const idWidth = hasIdColumn ? Math.min(9, Math.max(0, avail - nameWidth)) : 0;

  const cardH = panesH >= LAYOUT.cardHeight + 5 ? LAYOUT.cardHeight : 0;
  const previewH = Math.max(4, panesH - cardH - (cardH > 0 ? 1 : 0));

  const help =
    [HELP_FULL, HELP_MID, HELP_SHORT].find((h) => h.length + 2 <= innerW) ?? HELP_SHORT;

  useEffect(() => {
    if (busy) return;
    if (!focusedSlot || focusedSlot.status !== 'alive') {
      setInfo(null);
      setPreview(null);
      return;
    }
    let mounted = true;
    const refresh = async () => {
      const [i, p] = await Promise.all([
        fetchInfo(focusedSlot.session),
        fetchPreview(focusedSlot.session),
      ]);
      if (!mounted) return;
      setInfo((prev) => (eqInfo(prev, i) ? prev : i));
      setPreview((prev) => (eqSnapshot(prev, p) ? prev : p));
    };
    refresh();
    const id = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [focusedSlot?.session, focusedSlot?.status, busy]);

  const applyMove = (
    mover: (items: Item[], path: Path) => { items: Item[]; path: Path } | null,
  ) => {
    const result = mover(items, focusedPath);
    if (!result) return;
    setItems(result.items);
    const newFlat = flatten(result.items);
    const newIdx = findFlatIndex(newFlat, result.path);
    if (newIdx >= 0) setSelected(newIdx);
  };

  const handleInput = (input: string, key: Key) => {
    if (busy) return;

    if (renameInput !== null) {
      if (key.escape) {
        setRenameInput(null);
        setRenameSelected(false);
        return;
      }
      if (key.return) {
        const trimmed = renameInput.trim();
        if (trimmed) {
          setItems((curr) =>
            setAtPath(curr, focusedPath, (it) => ({ ...it, name: trimmed })),
          );
        }
        setRenameInput(null);
        setRenameSelected(false);
        return;
      }
      if (key.backspace || key.delete) {
        if (renameSelected) {
          setRenameInput('');
          setRenameSelected(false);
        } else {
          setRenameInput((s) => (s ?? '').slice(0, -1));
        }
        return;
      }
      if (input && !key.ctrl && !key.meta) {
        if (renameSelected) {
          setRenameInput(input);
          setRenameSelected(false);
        } else {
          setRenameInput((s) => (s ?? '') + input);
        }
      }
      return;
    }

    if (key.ctrl && input === 'd') {
      Bun.spawn({
        cmd: ['tmux', 'detach-client'],
        stdout: 'ignore',
        stderr: 'ignore',
      });
      return;
    }
    if (key.ctrl && input === 'c') return exit();
    if (input === 'G' || input === 'z' || input === '-') {
      setItems((curr) => collapseAll(curr));
      return;
    }

    if (moveMode) {
      if (key.upArrow) return applyMove(moveUp);
      if (key.downArrow) return applyMove(moveDown);
      if (key.escape || key.return || input === 'm') {
        setMoveMode(false);
        return;
      }
      return;
    }

    const digit =
      input.length === 1 && input >= '0' && input <= '9' ? parseInt(input, 10) : null;
    if (digit !== null) {
      const newBuffer =
        awaitingDigit && digitBuffer !== null ? digitBuffer * 10 + digit : digit;
      setDigitBuffer(newBuffer);
      setAwaitingDigit(false);
      if (newBuffer >= 1 && newBuffer <= flat.length) {
        setSelected(newBuffer - 1);
      }
      return;
    }
    if (input === '+' && digitBuffer !== null) {
      setAwaitingDigit(true);
      return;
    }
    if (digitBuffer !== null || awaitingDigit) {
      setDigitBuffer(null);
      setAwaitingDigit(false);
    }

    if (key.upArrow) {
      setSelected((s) => (s - 1 + flat.length) % flat.length);
      return;
    }
    if (key.downArrow) {
      setSelected((s) => (s + 1) % flat.length);
      return;
    }
    if (input === 'a') {
      const used = new Set(collectSlotNames(items));
      const newSlot: Slot = {
        kind: 'slot',
        name: uniqueName(used),
        session: sessionId(),
        status: 'fresh',
      };
      const result = addSlotAt(items, focusedPath, newSlot);
      setItems(result.items);
      const newFlat = flatten(result.items);
      const newIdx = findFlatIndex(newFlat, result.path);
      if (newIdx >= 0) setSelected(newIdx);
      return;
    }
    if (input === 'g') {
      const used = new Set(collectGroupNames(items));
      const newGroup: Group = {
        kind: 'group',
        name: uniqueGroupName(used),
        collapsed: false,
        children: [],
      };
      const newItems = [...items, newGroup];
      setItems(newItems);
      setSelected(flatten(newItems).length - 1);
      return;
    }
    if (input === 'r') {
      const name =
        focusedEntry.kind === 'slot'
          ? focusedEntry.slot.name
          : focusedEntry.group.name;
      setRenameInput(name);
      setRenameSelected(true);
      return;
    }
    if (input === 'm') {
      setMoveMode(true);
      return;
    }
    if (input === 'x') {
      if (flat.length <= 1) return;
      if (focusedEntry.kind === 'slot') {
        Bun.spawn({
          cmd: ['tmux', '-L', 'luna', 'kill-session', '-t', focusedEntry.slot.session],
          stdout: 'ignore',
          stderr: 'ignore',
        });
        const newItems = removeAtPath(items, focusedPath);
        setItems(newItems);
        const newFlat = flatten(newItems);
        setSelected(Math.min(selected, newFlat.length - 1));
      } else if (focusedEntry.group.children.length === 0) {
        const newItems = removeAtPath(items, focusedPath);
        setItems(newItems);
        const newFlat = flatten(newItems);
        setSelected(Math.min(selected, newFlat.length - 1));
      }
      return;
    }
    if (key.return) {
      if (focusedEntry.kind === 'group') {
        setItems((curr) =>
          setAtPath(curr, focusedPath, (it) =>
            it.kind === 'group' ? { ...it, collapsed: !it.collapsed } : it,
          ),
        );
        return;
      }
      const slot = focusedEntry.slot;
      setBusy(true);
      setItems((curr) =>
        setAtPath(curr, focusedPath, (it) =>
          it.kind === 'slot' ? { ...it, status: 'alive' as Status } : it,
        ),
      );
      (async () => {
        // A popup needs an attached tmux client. Started outside tmux (plain
        // `bun run src/index.tsx`) there is none, so open a terminal window.
        const popup = hasTmuxClient();
        const env = process.env as Record<string, string>;
        let proc: Bun.Subprocess | null = null;
        let suspended = false;
        if (popup) {
          proc = Bun.spawn({
            cmd: ['bash', '-c', buildScript(slot.session)],
            stdio: ['inherit', 'inherit', 'inherit'],
            env,
          });
        } else {
          Bun.spawnSync({
            cmd: ['bash', '-c', buildSetupScript(slot.session)],
            stdio: ['ignore', 'ignore', 'ignore'],
            env,
          });
          if (!openTerminalWindow(slot.session)) {
            // No known terminal emulator: fall back to attaching in place.
            // Unmounting the key listener makes Ink drop its stdin handler,
            // so it can't steal keystrokes from the tmux client.
            suspended = true;
            setInputSuspended(true);
            await new Promise((resolve) => setTimeout(resolve, 40));
            proc = Bun.spawn({
              cmd: ['bash', '-c', buildInlineScript(slot.session)],
              stdio: ['inherit', 'inherit', 'inherit'],
              env,
            });
          }
        }
        if (proc) await proc.exited;
        if (suspended) setInputSuspended(false);
        const alive = await checkAlive(slot.session);
        setItems((curr) =>
          setAtPath(curr, focusedPath, (it) =>
            it.kind === 'slot'
              ? { ...it, status: (alive ? 'alive' : 'dead') as Status }
              : it,
          ),
        );
        setBusy(false);
      })();
    }
  };

  const focusedDot = focusedSlot
    ? focusedSlot.status === 'alive'
      ? COLOR.alive
      : focusedSlot.status === 'dead'
        ? COLOR.dead
        : COLOR.fresh
    : COLOR.dim;

  const currentInfo =
    focusedSlot && info && info.session === focusedSlot.session ? info : null;
  const currentPreviewLines =
    focusedSlot && preview && preview.session === focusedSlot.session
      ? preview.lines
      : null;

  const slotCount = flat.filter((e) => e.kind === 'slot').length;
  const groupCount = flat.filter((e) => e.kind === 'group').length;

  const modeText = moveMode
    ? '↕ move mode · ↑↓ reorder · esc done'
    : renameInput !== null
      ? 'rename · ↵ apply · esc cancel'
      : digitBuffer !== null
        ? `→ slot ${digitBuffer}${awaitingDigit ? '+' : ''}`
        : '';

  const summary = `${slotCount} slot${slotCount === 1 ? '' : 's'}${
    groupCount > 0 ? ` · ${groupCount} group${groupCount === 1 ? '' : 's'}` : ''
  }`;

  return (
    <Box flexDirection="column" width={cols} height={rows} padding={LAYOUT.outerPad}>
      {!inputSuspended && <KeyListener handler={handleInput} />}
      {bannerBlock > 0 && <Banner compact={!bigBanner} width={innerW} />}

      {showHelp && (
        <Box width={innerW} justifyContent="center">
          <Text wrap="truncate"><Hints text={help} /></Text>
        </Box>
      )}

      {showStatus && (
        <Box width={innerW} justifyContent="flex-end">
          {modeText ? (
            <Box flexGrow={1}>
              <Text wrap="truncate"><Hints text={modeText} /></Text>
            </Box>
          ) : null}
          <Text color={COLOR.muted} wrap="truncate">{summary}</Text>
        </Box>
      )}

      <Box flexDirection="row" width={innerW} height={panesH} overflow="hidden">
        <Box
          flexDirection="column"
          borderStyle="round"
          borderColor={COLOR.border}
          paddingX={1}
          width={leftW}
          height={panesH}
          flexShrink={0}
          overflow="hidden"
        >
          <Box width={listInner} justifyContent="space-between">
            <Text bold wrap="truncate">{paintGradient('SESSIONS')}</Text>
            <Text>{ANSI_COLOR(MARK_COLORS[3]!)}{flat.length}{RESET}</Text>
          </Box>

          {slotsAbove > 0 && (
            <Text color={COLOR.muted} wrap="truncate">
              {truncate(`  ↑ ${slotsAbove} above`, listInner)}
            </Text>
          )}

          {flat.slice(slotStart, slotEnd).map((entry, idx) => {
            const i = slotStart + idx;
            const active = i === selected;
            const rv = active && renameInput !== null ? renameInput : null;
            const rs = active && renameInput !== null && renameSelected;
            if (entry.kind === 'group') {
              return (
                <GroupRow
                  key={`g-${entry.path[0]}`}
                  group={entry.group}
                  displayIndex={i + 1}
                  indexWidth={indexWidth}
                  width={listInner}
                  active={active}
                  moveMode={active && moveMode}
                  renameValue={rv}
                  renameSelected={rs}
                />
              );
            }
            return (
              <SlotRow
                key={entry.slot.session}
                slot={entry.slot}
                displayIndex={i + 1}
                indexWidth={indexWidth}
                width={listInner}
                nameWidth={nameWidth}
                idWidth={idWidth}
                active={active}
                indent={entry.indent}
                moveMode={active && moveMode}
                renameValue={rv}
                renameSelected={rs}
              />
            );
          })}

          {slotsBelow > 0 && (
            <Text color={COLOR.muted} wrap="truncate">
              {truncate(`  ↓ ${slotsBelow} below`, listInner)}
            </Text>
          )}
        </Box>

        {showSide && (
          <Box
            flexDirection="column"
            width={rightW}
            height={panesH}
            marginLeft={gap}
            flexShrink={0}
            overflow="hidden"
          >
            {cardH > 0 &&
              (focusedEntry.kind === 'group' ? (
                <GroupCard
                  group={focusedEntry.group}
                  width={rightW}
                  height={cardH}
                />
              ) : (
                <InfoCard
                  focusedName={focusedSlot!.name}
                  focusedStatus={focusedSlot!.status}
                  dotColor={focusedDot}
                  info={currentInfo}
                  width={rightW}
                  height={cardH}
                />
              ))}
            <Box marginTop={cardH > 0 ? 1 : 0} flexShrink={0}>
              <PreviewPane
                lines={focusedEntry.kind === 'slot' ? currentPreviewLines : null}
                width={rightW}
                height={previewH}
                status={focusedSlot?.status ?? 'fresh'}
              />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
