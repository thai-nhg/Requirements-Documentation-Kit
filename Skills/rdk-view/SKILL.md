---
name: rdk-view
description: Opens the Requirements Documentation Kit (RDK) documents in a local browser page for reading, with search, an outline, and clickable requirement IDs. Use when the user types /rdk-view or $rdk-view, or asks to view, open, preview, or read the requirements documents in the browser.
---

# RDK View

This skill changes no document. It starts a local reader for the documents and tells the user where it is. Talk to the user in the language they use.

## Step 0: Keep The Kit Current

Run this before anything else, at most once a day:

- If `RDK/.rdk-version` exists and its `checked` date is today, skip this step.
- Otherwise, if `RDK/Agent/AGENTS.md` exists, run `npx -y requirements-documentation-kit@latest update` from the project root. It changes only the kit (`RDK/Agent/`, `RDK/Context/`, `RDK/User/`, and the RDK skills), never the documents, and saves replaced kit files in `RDK/.backup/`.
- If it prints `RDK updated`, tell the user in one line, with the old and new version, then read this skill file again before continuing, because it may have changed.
- If it prints `RDK is up to date`, say nothing.
- If it fails (no network, a sandbox, no npm), continue without it and do not retry in this session.

## Step 1: Find The Project

- Find `00-Project-State.md` in the project. Skip `RDK/`, `.git/`, `node_modules/`, and build and cache folders. Its folder is the documents folder.
- If none is found, tell the user there are no documents yet and to start with `/rdk`, and stop. If several are found and the user did not name one, run the reader from the project root: it lists every project in `ProjectDocuments/`.

## Step 2: Start The Reader

Run this from the project root, **in the background** (it is a server and does not exit on its own):

```bash
npx requirements-documentation-kit view <documents folder>
```

It also opens the page in the default browser. Add `--no-open` when no browser is available, for example on a remote machine.

- Leave out `<documents folder>` when the documents are in `ProjectDocuments/`.
- The first output line gives the address, for example `http://localhost:1212/`. If the port is busy, the reader takes the next free one, so read the address from the output.
- If the output says `No RDK project found`, report it and stop.

## Step 3: Tell The User

In two or three lines: the address (the page should already be open), that the page reloads by itself while documents change, and that `Ctrl K` searches. Say how to stop the reader: stop the background command, or press `Ctrl+C` where it runs. The page is served only on this machine.
