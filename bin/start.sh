#!/bin/bash
set -e

SESSION_NAME="luna"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
START_CWD="${LUNA_CWD:-$(pwd)}"

if ! command -v tmux &> /dev/null; then
  echo "tmux not found. Install tmux or run the app directly with: bun run src/index.tsx"
  exit 1
fi

SUM=sha1sum
command -v sha1sum >/dev/null 2>&1 || SUM=shasum
code_stamp() {
  { find "$SCRIPT_DIR/src" -type f | sort | xargs cat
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

tmux new-session -d -s "$SESSION_NAME" -c "$START_CWD" "bun run '$SCRIPT_DIR/src/index.tsx'"
tmux set-option -t "$SESSION_NAME" @luna_stamp "$STAMP"
tmux set-option -t "$SESSION_NAME" status off
exec tmux attach -t "$SESSION_NAME"
