# Sourced (hidden) by assets/demo.tape: replays saved Agent replies so the recording needs no sign-in.
# `claude -p "/rdk"` prints rdk-output.md; `claude -c -p ...` prints rdk-output-2.md and writes the
# same documents the panel demo shows (assets/demo/panel/ShopLite). `npx ... view` runs the real reader.

replay() {
  sed -E -e 's/\*\*([^*]+)\*\*/\x1b[1;31m\1\x1b[0m/g' -e 's/`([^`]+)`/\x1b[36m\1\x1b[0m/g' "$1" |
    while IFS= read -r l; do printf '%s\n' "$l"; sleep 0.12; done
}

claude() {
  printf '\e[2mRunning /rdk ...\e[0m'; sleep 3; printf '\r\e[K'
  if [ "$1" = "-c" ]; then
    mkdir -p ProjectDocuments && cp -r /vhs/assets/demo/panel/ShopLite ProjectDocuments/
    replay /vhs/assets/demo/rdk-output-2.md
  else
    replay /vhs/assets/demo/rdk-output.md
  fi
}

npx() { node /vhs/bin/init.js view --no-open; }
