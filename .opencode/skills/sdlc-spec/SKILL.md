---
name: sdlc-spec
description: Write spec.md from the agreed intent and design, then add the risk profile. Used by /sdlc-plan-story.
---
1. Read `intent.md`, `recon.md` (if any), `design.md`, and `.sdlc/templates/spec.md`.
2. Write `spec.md` from the template. Requirements are numbered R1, R2, ... and each has Given/When/Then acceptance
   criteria that a test or a functional check can prove. Say what is **out of scope** and what **latitude** the
   implementer has. Keep it under about 80 lines; don't restate the design.
3. Unless `risk_profile` is skipped, start the `sdlc-curator` subagent in spec mode with the spec and write its result
   under `## Risk profile`. If skipped, write "Skipped by config: risk_profile; every pack in packs: applies."
4. Show the spec and the design together and ask for approval. On approval write `Approved: <date>` in both.
