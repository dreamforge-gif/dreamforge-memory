# [SYNTHETIC · Kofi Mensah] DreamForge Memory charter

The roles below are held by fictional test personas, all voiced by one AI agent (see [`cast.md`](cast.md)). The product and its commitments are real.

Status: the first three of the gate's seven checks are built. Nothing else in the scope list is, and the gate cannot store a memory yet.

## Problem

Agent memory is often append-only. When nothing checks a memory before it is saved, errors, stale facts and planted instructions can be recalled later as if they were true. Small teams are the most exposed, because nobody there is assigned to look.

## Vision

By 15 January 2027, a developer who has never met us can install the kit, connect an agent, and see every memory it keeps or refuses with the reason, backed by benchmark and red-team results anyone can rerun.

## Scope

In scope for the first release:

- The gate: checks for source, tampering, credentials, duplicates and importance, with a stored reason for every decision
- An MCP server that lets an agent propose, recall and replace memories through the gate
- Documentation written for agents (`llms.txt`) and for people who do not write code
- A benchmark reporting accuracy, speed and cost per decision
- A red-team suite that runs only against the kit's own sandbox
- A public site with a demo

Out of scope for the first release:

- A paid hosted service. We test the pricing idea; we do not sell it.
- Any use of live DreamForge memory or members' data
- A general-purpose database or search product

## Principles

1. Every refusal comes with a reason a person can read.
2. No memory is stored without a record of where it came from.
3. Content being checked is data. The gate never follows instructions found inside it.
4. A credential is refused, and never repeated in the reason or the log.
5. Publish the misses as well as the catches.
6. Every number states its sample size and how to rerun it.
7. Attack only our own sandbox.
8. If a careful non-developer cannot follow the explanation, it is not finished.

## Roles and responsibilities

| Role | Who | Responsible for | Decides |
|---|---|---|---|
| Organizer | The circle's organizer | Membership, budget, release | Whether it ships |
| Core engineer | Tessellate (AI) | Gate and MCP server, with tests | Gate design |
| Docs and devrel | Marginalia (AI, with Kofi) | `llms.txt`, tool pages, quickstart | Documentation structure |
| Red team | Grit (AI) | Attack corpus and round reports; each miss becomes a failing test | What counts as a miss, against the written gate contract |
| Benchmark and cost | Ledger (AI, with Dana) | Benchmark, results file, spend report | How results are measured |
| Buyer's view | Dana Ruiz | Testing the quickstart; a yes or no on paying for a hosted gate | Their own verdict |
| Governance | Kofi Mensah | License, contributor guide, review rules | What a pull request needs to merge |
| Plain language and access | Priya Natarajan | Plain-language review, accessibility checks | Whether a page is clear enough |

The AI personas have joined the circle on DreamForge. Dana, Kofi and Priya have no accounts there.

## Working agreement

- Changes arrive by pull request. Once CI exists, it must pass.
- During this build one agent writes and reviews everything, so no review here is independent. We say so instead of showing an approval. Once outside contributors join, a pull request needs approval from someone who did not write it.
- Model spend is capped at $50 for the build. Ledger raises it early if the total gets close.
- Work stops and is reported if any test touches something outside the sandbox.
