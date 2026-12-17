# RDK Change

Any text after `change` is the change the user wants. Run "Find The Kit And The Project" from `SKILL.md` first.

## Step 1: Bootstrap

Follow `RDK/Agent/AGENTS.md` Section 3, reading the files it lists for the documents the change touches, plus `Agent/03-SRS/06-Change Request Workflow.md` and `Agent/03-SRS/07-Traceability Workflow.md`.

## Step 1: Get The Change

If the user typed no change, ask what should change and why. If the request is ambiguous, ask before logging it.

## Step 1: Run The Workflow

Run Change Request / Patch Mode (`Agent/01-Core/02-Run Modes.md` Mode 4) through every step of `Agent/03-SRS/06-Change Request Workflow.md`, with the formality of the project's Profile:

- Log the change request, then present the impact analysis.
- **Stop and wait for the user's decision** before editing anything. Never patch `APPROVED` or `REVIEW` content without it.
- After approval, change only the affected items, validate the patch, and update `00-Project-State.md`.
- Never set `APPROVED`; only the approver for the Profile can.
