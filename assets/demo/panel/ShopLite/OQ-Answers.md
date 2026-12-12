---
document_type: oq_answers
oq_answers_schema_version: "1.0"
project: "ShopLite"
oq_blank_answer: unanswered
last_written_by_agent: 2026-12-11
---

# Open Question Answer Sheet - ShopLite

This sheet lists every open question of the project in one place so you can answer them without searching through the documents. The questions themselves stay in the Open Questions table of the document that owns them; that table remains the record.

## How To Answer

1. Write your answer in the **Decision** field of each question. You may pick an option (for example `B`), accept the recommendation, or write your own answer.
2. Use **Notes** for anything else: conditions, exceptions, or who to ask.
3. An empty **Decision** field means the question stays open.
4. When you are done, tell the Agent that the sheet is filled.

## Open Questions

### Blocks Step Business Documents

#### OQ-ORD-001 Customer accounts

| Field | Content |
|---|---|
| Owning Document | BRD, Section 10.1 |
| Question | Do customers need accounts, or is guest checkout enough? |
| Why It Is Asked | Left open in the 2026-11-20 meeting. It decides whether login and order history are in scope. |
| Affected Items | BRD 3.3, STR-PAY-001 |
| Options | (A) Guest checkout only / (B) Optional accounts / (C) Accounts required |
| Agent Recommendation | (A) Guest checkout only for the first release: it is the smallest change to the current code. Accounts can come later. |
| **Decision** | |
| Notes | |

### Blocks Step Users & Product Documents

#### OQ-PAY-001 Payment provider

| Field | Content |
|---|---|
| Owning Document | BRD, Section 10.1 |
| Question | Which payment provider will the bakery use? |
| Why It Is Asked | The payment requirements depend on what the provider offers. |
| Affected Items | DEP-PAY-001, STR-PAY-001, RISK-PAY-001 |
| Options | (A) A provider the bakery already uses / (B) Let the developer propose two options |
| Agent Recommendation | No recommendation; this is your decision. |
| **Decision** | |
| Notes | |

## Applied Answers

| Date Applied | Question ID | Answer Applied | Resulting Decision Or Resolution |
|---|---|---|---|
