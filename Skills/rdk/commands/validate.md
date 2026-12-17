# RDK Validate

Any text after `validate` is the scope of the audit. Run "Find The Kit And The Project" from `SKILL.md` first.

## Step 1: Bootstrap

Follow `RDK/Agent/AGENTS.md` Section 3, reading the files it lists for the documents in scope.

## Step 1: Choose The Scope

If the user gave no scope, propose one from `00-Project-State.md` (for example, the documents in `REVIEW`, or the whole Document Set) and wait for the reply.

## Step 1: Audit

Run Audit / Validation Mode (`Agent/01-Core/02-Run Modes.md` Mode 3):

- The documents are read-only. Do not fix, rewrite, or approve anything.
- First run `npx requirements-documentation-kit check <OutputLocation> --json` from the project root. It reports duplicate IDs, references to undefined or deprecated IDs, table of contents gaps, untranslated keywords, and marker counts. Use its findings as the mechanical results; do not write your own script for these checks.
- Apply `Agent/03-SRS/04-Micro Validation.md` and `Agent/03-SRS/05-Macro Validation.md` to the SRS, and the "Checks" sections of the output contracts in `Agent/02-Discovery/` to BRS, StRS, BRD, and PRD.
- Write the report in the format of `Agent/03-SRS/05-Macro Validation.md` Section 8 into `<OutputLocation>/Reports/`. State whether each check was mechanical or semantic.
- Do not introduce new requirements.

## Step 1: Hand Over

Summarize the failed checks in a few lines and record the run in `00-Project-State.md`. Offer next steps: `/rdk change` for fixes that change requirements, or `/rdk` to continue the pipeline.
