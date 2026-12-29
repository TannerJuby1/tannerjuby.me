# Step 1: Housekeeping and baseline
Requirements: R4, R14      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

Retrospective record, written after the fact from the commits and the conversation.

## What changes
- Branch `redesign/v2`; `site.config.ts` domain `tannerjuby.com` to `tannerjuby.me`.
- `docs/baseline/paths.txt` (59 live paths) and ignored screenshots; four unlisted live recipe paths recorded.
- 26 photos moved from `public/` to gitignored `source-photos/originals/`; 2000 px WebP copies in `source-photos/web/`.
- Private Notion page "Personal Website CMS" created.

## Policies that apply
karpathy (surgical changes), core (no secret leakage), notion (public-content-privacy: strip metadata).

## Verification
- `pnpm test` → typecheck, lint, format, 2 unit tests pass.
- `pnpm build` (baseline) → exit 0; compile 3.7 min, 69 pages in 4.0 min, about 310 Notion fetches.
- Sharp metadata check over all web copies → 0 with EXIF, XMP, IPTC or ICC; 15 originals had GPS.

## Functional checks (for the developer to try by hand)
1. Open `docs/baseline/paths.txt` → 59 paths, includes `/cookbook`, `/portfolio`, `/resume`.
2. `git check-ignore source-photos` → ignored.

Approved: retrospective

## Implementation log
- Commits: `99ba235`, `7ee86ff`, `78f3139`.
- Finding: the live sitemap advertised `tannerjuby.com` (does not resolve) and omitted four live recipes.
- Not done here: baseline screenshots are local only (25 MB, gitignored).
