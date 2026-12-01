---
name: diagnosing-bugs
description: Diagnose reproducible bugs and performance regressions in the Next.js and Notion site using a focused feedback loop, evidence, and regression verification.
---

# Diagnosing bugs

Adapted from `dcs-sdlc/.agents/skills/diagnosing-bugs` in the shared AI library. Repository paths below are relative to the project root.

## 1. Build a useful feedback loop

- Read `AGENTS.md`, relevant working rules, and the affected code path.
- Identify the exact user-visible symptom and environment: route, Notion page, development or production, theme/device when relevant, and expected versus actual behavior.
- Establish a focused command or browser interaction that detects that symptom. Prefer an existing test, HTTP request, Node script, or browser check over introducing new tooling.
- Run it and capture the result. The check must fail on this bug, not merely confirm that the app starts.
- For intermittent failures, record the reproduction rate and conditions. For performance problems, measure a baseline before changing code.
- Keep secrets and private Notion content out of shared logs and artifacts. Use environment variables rather than printing credentials.
- If reproduction is blocked, report what was tried and request the missing input or access. Clearly label any remaining analysis as unverified.

## 2. Minimize and investigate

- Reduce the input or interaction while preserving the symptom.
- Form falsifiable hypotheses and test the most plausible ones. Change one variable at a time; use targeted instrumentation rather than logging everything.
- For content or navigation issues, trace the relevant flow through `lib/get-page-data.ts`, `lib/resolve-notion-page.ts`, `lib/notion.ts`, record-map merging, URL mapping, and `components/NotionPage.tsx` as applicable.
- Distinguish fresh page content from cached, partial navigation records. Check URL configuration and query parameters before assuming a routing failure.
- For hydration or theme issues, inspect the server/client boundary, `app/providers.tsx`, and `lib/use-dark-mode.ts`.
- Consult the installed Next.js documentation before changing framework behavior.

## 3. Fix and prove

- Make the smallest change addressing the demonstrated cause.
- Where a meaningful automated seam exists, turn the reproduction into a regression test that exercises the real failure path. Follow `docs/agents/testing.md` and include new suites in the test command.
- Rerun the original scenario as well as the regression test. A minimized test alone may miss the full interaction.
- Run relevant broader checks, then remove temporary instrumentation and throwaway artifacts created for the investigation.
- Summarize the cause, fix, evidence, and any remaining verification limitations.
