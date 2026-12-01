---
name: handoff
description: Write a compact handoff document when the user asks to prepare a fresh agent session to continue this project's work.
disable-model-invocation: true
---

# Handoff

Adapted from `dcs-sdlc/.agents/skills/handoff` in the shared AI library.

When asked to prepare a handoff:

1. Identify the next session's goal from the user's request and current work.
2. Write a concise Markdown document in the harness-approved temporary directory, otherwise `$TMPDIR` or the operating system's temporary directory. Use the user's requested destination if supplied.
3. Include the repository path and branch, objective, constraints, current status, relevant uncommitted work, decisions, blockers, and concrete next steps.
4. Record commands actually run and their outcomes, including incomplete verification. Distinguish existing user work from changes made during this session.
5. Reference existing plans, docs, issues, commits, and diffs by path or URL rather than duplicating them. Include `AGENTS.md` as the entry point for project conventions.
6. Include suggested skills for the next task, naming only available skills that genuinely fit.
7. Redact secrets and unnecessary personal or private Notion content.
8. Return the handoff file path and a brief description of what the next session should do first.
