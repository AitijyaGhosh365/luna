#!/bin/bash
set -e

SESSION_NAME="luna"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
START_CWD="${LUNA_CWD:-$(pwd)}"

# tmux only renders UTF-8 box/block glyphs when the client's locale has a
# UTF-8 charset. Without it tmux falls back to ACS and the UI turns into
# "_" / "q" / "x". Force UTF-8 for the client (and the session) when needed.
case "${LC_ALL:-${LC_CTYPE:-${LANG:-}}}" in
  *UTF-8*|*utf8*|*UTF8*) ;;
  *)
    unset LC_ALL
    export LC_CTYPE=C.UTF-8
    ;;
esac

if ! command -v tmux &> /dev/null; then
  echo "tmux not found. Install tmux or run the app directly with: bun run src/index.tsx"
  exit 1
fi

SUM=sha1sum
command -v sha1sum >/dev/null 2>&1 || SUM=shasum
code_stamp() {
  { find "$SCRIPT_DIR/src" -type f | sort | xargs cat
    cat "$SCRIPT_DIR/luna" "$SCRIPT_DIR/bin/start.sh"
    cat "$SCRIPT_DIR/tmux-commands.json" "$SCRIPT_DIR/package.json"
  } | "$SUM" | cut -d' ' -f1
}
STAMP="$(code_stamp)"

if tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  RUNNING_STAMP="$(tmux show-options -t "$SESSION_NAME" -v @luna_stamp 2>/dev/null || true)"
  if [ -n "$STAMP" ] && [ "$RUNNING_STAMP" != "$STAMP" ]; then
    echo "luna: sources changed — restarting session '$SESSION_NAME'"
    tmux kill-session -t "$SESSION_NAME" 2>/dev/null || true
  else
    exec tmux attach -t "$SESSION_NAME"
  fi
fi

COLS="$(tput cols 2>/dev/null || echo 80)"
ROWS="$(tput lines 2>/dev/null || echo 24)"
tmux new-session -d -s "$SESSION_NAME" -x "$COLS" -y "$ROWS" -c "$START_CWD" \
  "bun run '$SCRIPT_DIR/src/index.tsx'"
tmux set-option -t "$SESSION_NAME" window-size latest
tmux set-option -t "$SESSION_NAME" @luna_stamp "$STAMP"
tmux set-option -t "$SESSION_NAME" status off
exec tmux attach -t "$SESSION_NAME"
