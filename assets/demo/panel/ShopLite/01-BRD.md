---
title: "ShopLite - Business Requirements Document"
aliases:
  - "ShopLite BRD"
document_type: brd
brd_schema_version: "1.0"
project: "ShopLite"
project_profile: TEAM
depth: Lite
output_language: en
role_in_layer: Primary
version: "0.1"
status: REVIEW
authors:
  - "Agent"
reviewers:
  - "Developer"
approvers:
  - "Bakery owner"
created: 2026-12-11
last_updated: 2026-12-11
tags:
  - brd
  - requirements
---

# Business Requirements Document

## Table Of Contents

- [2. Business Context](#2-business-context)
  - [2.1 Background](#21-background)
  - [2.2 Problem Or Opportunity Statement](#22-problem-or-opportunity-statement)
  - [2.3 Business Objectives And Success Metrics](#23-business-objectives-and-success-metrics)
- [3. Scope](#3-scope)
  - [3.1 In Scope](#31-in-scope)
  - [3.2 Out Of Scope](#32-out-of-scope)
  - [3.3 Future Scope](#33-future-scope)
  - [3.5 Assumptions, Constraints And Dependencies](#35-assumptions-constraints-and-dependencies)
- [6. Requirements](#6-requirements)
  - [6.1 Business Requirements](#61-business-requirements)
  - [6.2 Stakeholder Requirements](#62-stakeholder-requirements)
- [7. Business Rules](#7-business-rules)
- [10. Risks, Open Questions And Decisions](#10-risks-open-questions-and-decisions)
  - [10.1 Open Questions](#101-open-questions)
  - [10.2 Decisions](#102-decisions)
  - [10.3 Business Risks](#103-business-risks)

## 2. Business Context

**Last Updated**: 2026-12-11
**Status**: REVIEW
**Author**: Agent

### 2.1 Background

A small bakery sells cakes for pickup in store. ShopLite (v0.3.0, Express + SQLite) already lets customers browse products and place an order. Payment happens only at pickup, and the owner learns about new orders only by checking the app. Source: `README.md`, existing code (P4).

### 2.2 Problem Or Opportunity Statement

Customers cannot pay when they order, so unpaid orders may never be collected. The owner hears about new orders late, which makes next-day baking hard to plan. Source: `docs/meeting-notes-2026-11.md` (P3).

### 2.3 Business Objectives And Success Metrics

| Business Goal ID | Objective | Owner | Expected Outcome | Priority | Source | Status |
|---|---|---|---|---|---|---|
| BG-ORD-001 | Let customers pay online when they order | Bakery owner | Fewer orders that are never collected | Must | Meeting notes 2026-11-20 | REVIEW |
| BG-ORD-002 | Plan next-day baking from a fixed order cutoff | Bakery owner | Every order for tomorrow is known by 6 pm | Must | Meeting notes 2026-11-20 | REVIEW |
| BG-ORD-003 | Tell the owner about new orders right away | Bakery owner | No new order goes unnoticed | Should | Meeting notes 2026-11-20 | REVIEW |

| Success Criterion ID | Related Goal | Metric | Target | Measurement Method | Evaluation Time | Owner |
|---|---|---|---|---|---|---|
| SC-ORD-001 | BG-ORD-001 | Share of orders paid online | [TBD] | Order records | 3 months after launch | Bakery owner |
| SC-ORD-002 | BG-ORD-003 | Time from order to owner notification | [TBD] | SMS delivery log | 1 month after launch | Developer |

## 3. Scope

**Last Updated**: 2026-12-11
**Status**: REVIEW
**Author**: Agent

### 3.1 In Scope

- Online payment at order time (BG-ORD-001).
- Order cutoff at 6 pm for next-day pickup (BR-ORD-001).
- SMS to the owner when a new order arrives (BG-ORD-003).

### 3.2 Out Of Scope

- Delivery to the customer's address. Pickup in store only.

### 3.3 Future Scope

- Customer accounts, depending on OQ-ORD-001.

### 3.5 Assumptions, Constraints And Dependencies

| ID | Type | Statement | Source |
|---|---|---|---|
| ASM-ORD-001 | Assumption | Products, prices, and pickup stay as the current code implements them. | Existing code (P4), to be confirmed |
| DEP-PAY-001 | Dependency | Online payment needs a payment provider; none is chosen yet (OQ-PAY-001). | Meeting notes 2026-11-20 |

## 6. Requirements

**Last Updated**: 2026-12-11
**Status**: REVIEW
**Author**: Agent

### 6.1 Business Requirements

| Business Goal ID | Summary | Success Criteria |
|---|---|---|
| BG-ORD-001 | Online payment | SC-ORD-001 |
| BG-ORD-002 | Fixed order cutoff | BR-ORD-001 |
| BG-ORD-003 | New order SMS | SC-ORD-002 |

### 6.2 Stakeholder Requirements

| Requirement ID | Statement | Stakeholder | Parent | Priority | Source | Status |
|---|---|---|---|---|---|---|
| STR-PAY-001 | The customer shall be able to pay for an order online when placing it. | Customer | BG-ORD-001 | Must | Meeting notes 2026-11-20 | REVIEW |
| STR-ORD-001 | The owner shall be able to see all orders for the next day after the cutoff. | Bakery owner | BG-ORD-002 | Must | Meeting notes 2026-11-20 | REVIEW |
| STR-ORD-002 | The owner shall receive an SMS when a new order is placed. | Bakery owner | BG-ORD-003 | Should | Meeting notes 2026-11-20 | REVIEW |

## 7. Business Rules

**Last Updated**: 2026-12-11
**Status**: REVIEW
**Author**: Agent

| Rule ID | Rule Name | Category | Rule Statement | Source | Priority | Status |
|---|---|---|---|---|---|---|
| BR-ORD-001 | Next-day cutoff | Timing | Orders placed before 6 pm are for pickup the next day; orders placed after 6 pm are for the day after. [REVIEW: confirm the second half] | Meeting notes 2026-11-20 | Must | REVIEW |

## 10. Risks, Open Questions And Decisions

**Last Updated**: 2026-12-11
**Status**: REVIEW
**Author**: Agent

### 10.1 Open Questions

| Question ID | Question | Context | Affected Sections | Owner | Due Date | Status | Resolution |
|---|---|---|---|---|---|---|---|
| OQ-ORD-001 | Do customers need accounts, or is guest checkout enough? | Left open in the 2026-11-20 meeting | 3.3, STR-PAY-001 | Bakery owner | 2026-12-18 | OPEN | |
| OQ-PAY-001 | Which payment provider will the bakery use? | Needed before the payment requirements can be written | DEP-PAY-001, STR-PAY-001 | Bakery owner | 2026-12-18 | OPEN | |

### 10.2 Decisions

| Decision ID | Decision | Date | Decision Owner | Rationale | Affected Items | Status |
|---|---|---|---|---|---|---|
| DEC-GEN-001 | Profile TEAM, Tier 1, Document Set BRD + Lean PRD + SRS, BRD depth Lite | 2026-12-11 | Bakery owner | Owner and one developer; a short BRD is enough for now | All documents | APPROVED |
| DEC-GEN-002 | Output Location `ProjectDocuments/ShopLite/` | 2026-12-11 | Bakery owner | Default location | All documents | APPROVED |
| DEC-GEN-003 | Source table from the `/rdk` scan confirmed as is; nothing approved yet, so the meeting notes stay at P3 | 2026-12-11 | Bakery owner | Answer to the scan questions | Source Register | APPROVED |
| DEC-ORD-001 | Pickup in store only; no delivery | 2026-12-11 | Bakery owner | Matches the current business | 3.2 | REVIEW |

### 10.3 Business Risks

| Risk ID | Risk | Cause | Impact | Probability | Severity | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| RISK-PAY-001 | Card data handled by ShopLite itself | Payment built in-house | Security and compliance burden | Low | High | Use a hosted payment page from the provider | Developer | REVIEW |
