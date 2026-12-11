# 03 - Context Rules

## 1. Purpose

This document governs how the Agent reads, summarizes, and refreshes documents during SRS work. Context is a limited resource. Loading irrelevant material increases the risk of omissions, stale reasoning, and accidental instruction drift.

## 2. Bootstrap Reading Order

The reading order, and when each kit file is needed, is defined once in `Agent/AGENTS.md` Section 3. Read only the files whose trigger applies to the current task.

## 3. Read Versus Summarize

| Condition | Action |
|---|---|
| Kit instruction file whose trigger applies (`Agent/AGENTS.md` Section 3) | Read in full. |
| SRS template in Draft or Full Generation Mode | Read in full. |
| SRS template in Incremental Mode | Read the target section and shared conventions. |
| Large client source document | Summarize first, then re-read relevant passages before writing. |
| Existing `<OutputLocation>` output (any document) | Read the target section in full before editing. |
| Upstream BRS, BRD, StRS, or PRD while writing a downstream document | Read the referenced IDs in full; summarize the rest. |

## 4. Required Summary Format

When summarizing a source document, use this structure:

```markdown
## Summary Of: [Document Name]

- **Key Decisions**:
- **Stated Requirements**:
- **Constraints / Restrictions**:
- **Open Questions / Ambiguities**:
- **Conflicts Detected**:
```

Summaries support triage only. The Agent must re-read relevant source content before writing or modifying requirements.

## 5. When To Re-Read

The Agent must re-read source content when:

- It is about to write or modify a section that depends on that source.
- A `[CONFLICT]` marker involves that source.
- A change request references that source.
- A previous summary is more than two task cycles old.
- The user challenges or updates the meaning of a previous source.

## 6. Files To Avoid During Normal SRS Generation

| Path | Rule |
|---|---|
| `User/*` | Do not read unless the user asks to maintain or audit the kit. |
| `.git/*` | Do not read for requirements analysis. |
| Unlisted files outside `Agent/`, `Context/`, and `<OutputLocation>` | Do not read unless the user explicitly references them, the file is in the Source Register (`00-Project-State.md` Section 1.3), or the user runs the `/rdk` command, whose project scan is read-only. |

## 7. Context Budget Guidance

Use the context window deliberately:

| Zone | Approximate Allocation |
|---|---:|
| Operating instructions | 15-20 percent |
| Source data | 40-50 percent |
| Reasoning and validation | 20-30 percent |
| Output buffer | 10-15 percent |

If context becomes saturated, summarize completed material and re-read only the specific source passages needed for the next write.
