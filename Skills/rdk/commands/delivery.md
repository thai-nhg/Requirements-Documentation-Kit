# RDK Delivery

Any text after `delivery` is the user's instruction for this run, for example which document to build. Run "Find The Kit And The Project" from `SKILL.md` first.

## Step 1: Bootstrap

Follow `RDK/Agent/AGENTS.md` Section 3, reading the files it lists for Stage S6.

## Step 1: Check Entry

Check the Entry Conditions in `Agent/04-Delivery/01-Delivery Workflow.md` Section 2.

- If the Backlog or Release Plan is not in the Document Set, ask whether to add it (`Agent/01-Core/02-Run Modes.md` Section 4), and record the decision.
- If a condition still fails, say which one and what is needed (for example, an SRS in `REVIEW`, or a Standard PRD), and offer `/rdk` to get there. Stop.

## Step 1: Build

Run Delivery Mode (`Agent/01-Core/02-Run Modes.md` Mode 6) with `Agent/04-Delivery/01-Delivery Workflow.md`:

- Ask the Required Questions (Section 3) before writing.
- Never invent dates, estimates, capacity, or cadence.
- Run the Delivery Checks (Section 6), set the content to `REVIEW`, and ask for the S6 gate decision.
