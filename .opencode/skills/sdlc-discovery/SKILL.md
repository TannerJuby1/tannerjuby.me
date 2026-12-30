---
name: sdlc-discovery
description: Record a research, architecture or data-model discussion as a short decision note under the plan's discovery/ folder, so design.md and spec.md can point to it. Use after any exchange that gathered evidence and settled a decision bigger than one design bullet.
---
Discovery notes are the "why" behind `design.md`. The design lists decisions in one line each; a discovery note holds the evidence and the options for the ones that needed real investigation (an architecture, a data model, a vendor or API choice, a migration approach, a privacy question).

**When to write one.** A topic took more than a couple of exchanges, or you measured something, or the developer overruled your recommendation, or the answer will constrain later steps. Do not write one for a choice that is a single obvious line.

1. **Pick a topic slug** and read `.sdlc/templates/discovery.md`. Write `<plan folder>/discovery/<slug>.md` from it.
2. **Evidence first.** Before recommending, gather the facts that decide it (count the rows, read the API docs, run the query) and record what was measured, how, and when. State the number, not "most".
3. **Options and the decision.** List the real alternatives with one line for and against. Record the decision, who made it, and your recommendation if it differed. A reversal is a new note or an edit that says what it supersedes; never delete the old reasoning.
4. **Consequences.** What the decision enables and what it rules out, so a later step does not quietly undo it.
5. **Keep the index.** Maintain `<plan folder>/discovery/README.md`: one row per note (topic, one-line decision, status, where it is referenced). Link each note from the `design.md` decision or `spec.md` requirement it supports, in the form `(discovery/<slug>.md)`.
6. **Promote rules.** If a note produces a rule that should hold on future work, write it as a policy in the relevant pack (and in basic-sdlc's shared pack; see `docs/pack-maintenance.md`), and link it from the note.
7. **Keep it safe and short.** No tokens, secrets or personal data. About 80 lines each. Facts only in Evidence; judgment only in Decision.
