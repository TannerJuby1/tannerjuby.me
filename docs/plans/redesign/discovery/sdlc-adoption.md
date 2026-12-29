# Discovery: Adopting basic-sdlc
Date: 2026-12-28      Status: active

## Question
Replace this project's hand-adapted lite-sdd workflow with basic-sdlc, carry over the rules that matter, and record the redesign as a plan.

## Evidence
- `~/Documents/Development/AI/` holds `lite-sdd` (a scaffolder: `/plan`, `/implement`, `rules/`, `docs/brief.md`), `basic-sdlc` (installs into a project: gated stories, policy packs, templates), `dcs-sdlc` and `library` (shared rules and skills).
- This project had a lite-sdd-flavoured setup: a `/plan` command, `docs/agents/*.md` (karpathy, planning, existing-patterns, testing, internal-navigation) and an `AGENTS.md` that linked them; no `.sdlc/`.
- basic-sdlc v0.2.0 installs 77 files under `.opencode/` (all `sdlc-` prefixed) and `.sdlc/` (packs, templates, manifest) and gitignores the per-person model config. Its packs are policy packs; "context pack" is not a term in the library, so it was read as the packs plus the plan folder.
- Library audit against basic-sdlc: karpathy, ponytail, tdd, planning, feature documentation, follow-existing-patterns, version control, PR and grilling are covered. Not covered and relevant here: `internal-links` (added to pack `nextjs`) and an nvm shell rule (not needed: `.nvmrc` works without a preamble). Candidate skills not installed: `research`, `domain-modeling`. Not relevant: Mantine, OpenAPI, Rails, hours-log, eslint-prettier (this project uses oxlint and oxfmt).

## Decision
- Installed basic-sdlc; wrote `.sdlc/config.yaml`: packs karpathy, ponytail, tdd, react, security, nextjs, notion (core is always on); commands `pnpm test:lint && pnpm test:format`, `pnpm test:typecheck`, `pnpm test:unit`, `pnpm test`; no story id.
- Models (verified with `opencode models`): Claude Sonnet for the main conversation and implementer, Haiku for recon, verifier and the light implementer; OpenAI `gpt-6-luna` for the spec critic and reviewers and `gpt-6-luna-fast` for curator and plan auditor, for cross-family review. The owner had no basis to compare the OpenAI models and said luna had worked well; this is a one-line change and worth comparing on a real step.
- Retired the lite-sdd pieces: the `/plan` command and `docs/agents/`. Their content now lives in packs (`karpathy`, `tdd`, `react`, `nextjs`) and in `AGENTS.md` (project map, testing notes, navigation and Notion context). `diagnosing-bugs` and `handoff` skills are kept.
- New packs written to basic-sdlc from this project, per the owner's standing rule: `nextjs` (read-installed-docs-first, internal-links, secrets-stay-on-the-server, server-client-boundaries, choose-revalidation-on-purpose) and `notion` (official-api-pinned-version, read-only-site-token, schema-tolerant-reads, read-at-revalidation-not-per-visit, structure-content-for-the-features, migrate-content-expand-then-contract, stable-urls, public-content-privacy).
- New skill `sdlc-discovery` and template `discovery.md` in basic-sdlc: the discovery sessions had a repeatable shape (measure the real data, present options with a recommendation, record the decision and what it rules out), so that part is a skill. The conversation itself is too free-form to be a command. An "expand/contract migration" skill was considered and left as the `notion` pack's `migrate-content-expand-then-contract` policy plus `migration-playbook.md` until a second project needs it.
- Standing rule: when a rule or skill is added to a project, also add it to basic-sdlc's relevant pack (see `docs/pack-maintenance.md` there, and `AGENTS.md` here).
- Working agreement: nothing is committed, pushed or opened without the owner's review.

## Consequences
- basic-sdlc's three README, MASTERPLAN and workflow edits in its working tree were the owner's own uncommitted work and were not touched; all additions there are new files, plus one detection hint in `sdlc-init.md`.
- `/sdlc-status` finds this plan through `branch: redesign/v2`; step plans for steps 6 to 14 are written when each starts.

## Open questions
- Whether to install the `research` and `domain-modeling` library skills.
- Whether to add the standing rule to the global OpenCode instructions (no global `AGENTS.md` exists yet).

## Links
- `.sdlc/config.yaml`, `AGENTS.md`; basic-sdlc `packs/nextjs`, `packs/notion`, `opencode/skills/sdlc-discovery`, `templates/discovery.md`, `docs/pack-maintenance.md`.
