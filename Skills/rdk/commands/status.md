# RDK Status

Read-only: write, edit, or move nothing, apart from the kit update in Step 0 of `SKILL.md`. It only reports. Any text after `status` narrows the report. Run "Find The Kit And The Project" from `SKILL.md` first.

## Step 1: Read

Read `00-Project-State.md` and, if it exists, `OQ-Answers.md` in the same folder. Read other documents of the Document Set only to confirm a status the state file does not give.

## Step 1: Report

Keep it short, in this order:

1. **Settings:** Project Profile, Tier, Output Language, Document Set, Output Location (`00-Project-State.md` Section 1).
2. **Position:** current stage, its gate, and the next step (Section 3).
3. **Documents:** one row per document of the Document Register (Section 2): status and version.
4. **Open questions:** how many are open (Section 5), and how many `Decision` fields in `OQ-Answers.md` are filled but not applied yet.
5. **Attention:** `[CONFLICT]` markers, `[TBD]` density above the threshold in `Agent/01-Core/06-Human Interaction Protocol.md` Section 2.3, and a state file that disagrees with the documents.
6. **Suggested command:** `/rdk` to continue the pipeline or apply answers, `/rdk validate` to audit, `/rdk change` to change requirements, `/rdk delivery` for a backlog or release plan.
