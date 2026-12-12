# Records assets/demo.gif: /rdk on the sample project in assets/demo/shoplite, from the first scan to the
# documents being written, then the reader started on them.
# The first reply is a real `claude -p "/rdk"` run on that project (assets/demo/rdk-output.md); the second
# (assets/demo/rdk-output-2.md) writes the documents in assets/demo/panel/ShopLite. assets/demo/replay.sh
# replays both so the recording needs no sign-in and looks the same every time.
# assets/demo-panel.gif shows the same documents in the reader (recorded with Playwright, 1400x900).
# Keep the three in step: a change to the meeting notes or a reply must be reflected in those documents.
# Run from the repo root (needs Docker):
#   docker build -t rdk-vhs - < assets/vhs.Dockerfile
#   docker run --rm -v "$PWD:/vhs" rdk-vhs assets/demo.tape

Output assets/demo.gif

Set Shell "bash"
Set FontSize 15
Set Width 1400
Set Height 900
Set Padding 24
Set Theme "Dracula"
Set TypingSpeed 45ms

Hide
Type "cp -r /vhs/assets/demo/shoplite /tmp/ && cd /tmp/shoplite && mkdir -p RDK .claude && export PS1='\[\e[1;31m\]shoplite\[\e[0m\] $ '"
Enter
Type "source /vhs/assets/demo/replay.sh; clear"
Enter
Sleep 1s
Show

Type "ls"
Sleep 300ms
Enter
Sleep 1500ms

Type "cat docs/meeting-notes-2026-11.md"
Sleep 300ms
Enter
Sleep 3s

Type 'claude -p "/rdk"'
Sleep 500ms
Enter
Sleep 12s

Set TypingSpeed 25ms
Type 'claude -c -p "Table is correct, nothing approved, nothing missing. TEAM, Tier 1, English, BRD Lite + Lean PRD + SRS, default output location."'
Sleep 500ms
Enter
Sleep 10s

Set TypingSpeed 45ms
Type "npx requirements-documentation-kit view"
Sleep 300ms
Enter
Sleep 4s
