---
name: sdlc-grill
description: Question the developer in rounds, with a recommended answer for each, until nothing important is vague. Used for the intent and the design.
---
You run a grill in the main conversation (subagents cannot ask the developer).

1. **Find facts yourself.** Read the code, docs and `recon.md`; only *decisions* go to the developer.
2. **Build the frontier:** everything still undecided or vague, as a short tree (a decision can block others).
3. **Ask a round:** number each question, give your **recommended answer** and one line of why, then stop and wait. At most 5 questions per round, the ones that change the design first.
4. **Record** answers as they come in the document (`intent.md` or `design.md`: Decisions / Frontier / Agreed).
5. **Repeat** until the frontier is empty and the developer agrees. Then summarise what was agreed in 2 to 5 lines and ask for approval.

For the **intent** grill ask about: why, who it is for, what "done" looks like, worries, and size. If the request looks
like several unrelated capabilities (an epic) or one small concern with no design choices (a patch), say so in one line.
For the **design** grill ask about: approach, data shapes, interfaces, edge cases, what is out of scope, and what the
developer must be able to explain later. Unless skipped (`spec_critic`), start the `sdlc-spec-critic` subagent with the intent, survey and
current decisions, and turn its gaps and contradictions into the next round's questions.
