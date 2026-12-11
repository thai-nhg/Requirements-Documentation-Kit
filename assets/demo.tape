# Records assets/demo.gif: /rdk analysing the sample project in assets/demo/shoplite.
# The output shown is a real `claude -p "/rdk"` run on that project, saved in assets/demo/rdk-output.md
# and replayed here so the recording needs no sign-in and looks the same every time.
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
Type `claude(){ printf '\e[2mRunning /rdk ...\e[0m'; sleep 3; printf '\r\e[K'; sed -E 's/\*\*([^*]+)\*\*/\x1b[1;31m\1\x1b[0m/g' /vhs/assets/demo/rdk-output.md | while IFS= read -r l; do printf '%s\n' "$l"; sleep 0.12; done; }; clear`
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
