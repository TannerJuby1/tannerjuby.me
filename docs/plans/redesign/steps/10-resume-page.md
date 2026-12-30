# Step 10: Resume page
Requirements: R12      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: `/resume` is rebuilt from the CMS in the Topo Dark layout and shows the same content the old page did, entry for entry, with a PDF link and the phone number only when set. The URL does not change (`/resume`), so no redirect is needed. Legacy code stays untouched; the static `app/(site)/resume/page.tsx` takes over `/resume` from the legacy catch-all, as `/portfolio` did in step 9.

**Facts (checked 2026-12-29 through the API and the live page):**
- Resume Entries: 4 (Senior Software Engineer at Dark Corner Solutions, Aug 2023 to Nov 2026; Senior Software Engineer / Engineering Manager at DEPT, Mar 2018 to Aug 2023, role note "Manager: March 2022 – August 2023"; Software Engineer at ZenBanana, Sep 2014 to Mar 2018; the education entry, University of Colorado Denver, ended May 2017). `Link to portfolio` is on for Dark Corner and DEPT. Each work entry's bullets are its page body: 9, 5 and 2 `bulleted_list_item` blocks (16 in all), with url links inside.
- Skill Groups: 6 (Architecture, Languages, Backend, Frontend and Mobile, DevOps and Security, AI-Assisted Engineering), `Items` separated by `;`, ordered by `Order`.
- Site Settings: `Title` ("Senior Software Engineer · Denver, CO"), `Summary` (the profile paragraph), `Phone`, `Email`, `GitHub`, `LinkedIn`, `Resume PDF` (a Google Drive link) are all set today.
- The live page reads, in order: PDF link, name, title line, contact line, **Profile**, **Skills**, **Experience** (`Company | Location | Period | Portfolio`, then bullets), **Education** (`University of Colorado Denver | May 2017`).

1. **Pure logic** (`lib/resume/`, `node:test`; expected strings are copied from the live page, not computed):
   - `formatPeriod(start, end)`: `August 2023 – November 2026`; no `end` gives `... – Present`; only `end` gives `May 2017`. Parses `YYYY-MM-DD` by splitting the string, never `new Date(...)` in local time, so no timezone can move a month.
   - `entryMeta(entry)`: `Dark Corner Solutions | Denver, CO | August 2023 – November 2026`; omits empty parts; education gives `University of Colorado Denver | May 2017`; the role note is appended in the parenthesised form the old page used (`(Manager: March 2022 – August 2023)`).
   - `splitEntries(entries)`: work entries newest first by `Order`, education separate.
   - Shared `safeHttpsUrl` (move `safeProjectUrl` from `lib/portfolio/` to `lib/safe-url.ts`, same tests and the credentials rule; portfolio imports it). Used for the PDF, GitHub and LinkedIn links.
2. **Data.** `getResumeEntryBody(pageId)` in `lib/notion/data.ts`, same pattern as `getPortfolioBody` (`readBody`, tag `notion-resume`, 1 hour fallback). `getResumeEntries` and `getSkillGroups` already exist.
3. **Page** (`app/(site)/resume/page.tsx`, server, `revalidate = 3600`, metadata title "Resume"): reads settings, entries, skill groups and each work entry's body in parallel, passes plain props to `components/modules/resume/ResumePage/` (and small `ResumeEntry`, `SkillGroups` folders only where a part has its own behavior). Layout follows `docs/design/mockups/A-resume-dark.html`: a side column with the avatar (`/media/site/avatar`, "TJ" fallback as on the home page), name, `Title` line, contact lines and a "Download PDF" button; a main column with Profile (`Summary`), Skills (each group as a labelled row of chips), Experience (period on the left, role, `Company | Location | Period | Portfolio` line, body bullets through `BlockRenderer`) and Education. On a phone the columns stack. Empty parts are omitted: no phone line without `Phone`, no email without `Email`, no PDF button without a safe `Resume PDF`, no Portfolio link without `Link to portfolio`; a Portfolio link goes to `/portfolio`.
4. **Housekeeping.** `resumePath` constant in `lib/notion/slug.ts` next to `portfolioIndexPath`, used by the header nav (`SiteHeader.tsx:24`) and the home `ResumeCard` (`ResumeCard.tsx:35`), which both hold the literal today. Update the `AGENTS.md` map.

Not in this step: generating the PDF, a print stylesheet, structured data, any root-slug redirect (step 14), and editing the profile text itself.

## Policies that apply
- core: tests-in-the-step, no-secret-leakage
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- security: validate-at-boundaries
- nextjs: choose-revalidation-on-purpose, read-installed-docs-first, server-client-boundaries, internal-links, secrets-stay-on-the-server
- notion: official-api-pinned-version, public-content-privacy, read-at-revalidation-not-per-visit, read-only-site-token, schema-tolerant-reads, stable-urls
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass, including the new suites (period and meta strings equal the live page's text; phone, email, PDF and Portfolio parts absent when their data is empty or unsafe; sections in the old order).
- Stop `pnpm dev`, then `pnpm build` → passes; page count not lower than step 9's 81.
- Parity check against the live site: fetch `https://tannerjuby.me/resume` and the new `/resume` on `pnpm start`, strip markup, and confirm every phrase the old page has appears on the new one: the title line, the Profile paragraph, all 6 skill groups with every item, the 3 work headings with their `Company | Location | Period` lines, all 16 bullets, and the education line. The check lists anything missing.
- `/resume` returns 200; no `X-Amz` or `amazonaws` in its HTML; `/portfolio`, `/cookbook` and `/` still return 200.
- Rule check: no raw `div`/`span`/`a`/`img` or `style=` in new components without a comment; every component folder has its `.test.tsx` and `index.ts`.

## Functional checks (for the developer to try by hand)
1. Open `/resume` on desktop and a phone-width window, dark then light → side column and main column on desktop, stacked on a phone, no overflow; Resume is active in the header.
2. Compare it with the old resume (tannerjuby.me/resume) → same profile, skills, three jobs with their bullets and links, and the education line.
3. Click Download PDF → the PDF opens in a new tab; click a Portfolio link on the Dark Corner and DEPT jobs → the portfolio index.
4. Clear the phone number in Site Settings, revalidate → the phone disappears from the contact lines and nothing else moves; put it back.
5. Add a skill to a group in Notion and revalidate → it shows without a redeploy.
6. Tab through the page → visible focus on every link and button; no console errors.

Approved: 2026-12-29

## Implementation log
- Preflight (2026-12-29): on `redesign/v2`; `main` 0 commits ahead of this branch; step 9 is done. Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md` (image-cropping idea).
- Verify results:
- Review findings and rounds:
- Disputes:
- Changes requested by the developer:
- Implementation (2026-12-29): tests first (`lib/safe-url.test.ts`, `lib/resume/resume.test.ts`, three component suites) failed on missing modules, then passed. `safeProjectUrl` moved to `lib/safe-url.ts` as `safeHttpsUrl` (tests moved with it; portfolio `ProjectDetail` imports it). `resumePath` added to `lib/notion/slug.ts`, used by `SiteHeader` and `ResumeCard`. `getResumeEntryBody` added (tag `notion-resume`, 1h). New: `app/(site)/resume/page.tsx`, `components/modules/resume/{ResumePage,ResumeEntryItem,SkillGroups}`. `pnpm test` passes (159 unit, 106 component). Live dev `/resume` 200, no `amazonaws`; `/`, `/portfolio`, `/cookbook` 200; every old-page skill item, company line, role note and education line found on the new page. Name comes from `author` in `lib/config`. Education entries get no body fetch (the plan fetches bodies for work entries only). The skill-chip list resets `list-style` with a commented `style`. `pnpm build` not run (verifier).
- Review round 1 (2026-12-29): verifier clean (build 81/81, parity passes). Findings:
  1. mantine/style-props-then-scss-modules: FIXED. `SkillGroups.tsx` no longer uses `style`; a tiny `SkillGroups.module.scss` (`.chips { list-style: none }`) keeps the ul/li semantics. Mantine has no style prop for `list-style`, and `List` would still need layout changes. The existing role test (lists labelled by group, items as listitems) still passes.
  3. notion/schema-tolerant-reads: DISPUTED (below); added a test anyway, `resume entries ask only for columns the table has, and read when optional columns are missing` (`lib/notion/queries.test.ts`). It passed on first run because the behavior already existed (characterisation, no code change).
  - Hardening to flag for step 8 (not applied): `safeUrl` in `lib/notion/blocks.ts:83-91` accepts `https://user:pass@host` links in body text. Smallest fix: parse once and also require `!u.username && !u.password` for http(s), plus a case in `blocks.test.ts`. It is a restructure of the function, not a one-line change, so left for the developer.
- Disputes:
  - 2 (validate-at-boundaries): body links are validated where they enter the code, in the step 8 mapper: `lib/notion/blocks.ts:80` `allowedSchemes = http:, https:, mailto:, tel:`; `safeUrl` (`:83-91`) drops anything else (a failed `new URL` parse too), and `mapBlocks` applies it to every rich-text run (`:96`) and bookmark. Test: `links with an unsafe scheme lose their link, and an unsafe bookmark becomes unsupported` (`lib/notion/blocks.test.ts:325`) shows `javascript:` dropped, `mailto:` and `https:` kept, and a `javascript:` bookmark becoming unsupported. The resume page renders bullets through the same `BlockRenderer` (`ResumeEntryItem.tsx`), so `RichText` and `BookmarkBlock` only ever receive validated hrefs. `safeHttpsUrl` would be wrong for body text: it would silently remove legitimate `mailto:` and `tel:` links and plain `http:` links authors write in bullets. It is used for the fields that must be https (PDF, GitHub, LinkedIn, project URL). The one gap is credentials in http(s) body links (flagged above).
  - 3 (schema-tolerant-reads): `readPages` (`lib/notion/queries.ts:33-52`) retrieves the data source, builds `present` from its properties and sends `filter_properties: wanted.filter((name) => present.has(name))`; `fetchResumeEntries` (`:190`) goes through it. Covered by `requests only properties the data source has, so optional columns cannot break a query` and the new resume-specific test. Mappers default missing values (`kind` Work, `roleNote` '', `linkToPortfolio` false, `order` MAX). `getResumeEntryBody` returns `[]` for a page with no body (`ResumeEntryItem` renders no list: test `renders no bullets for an entry without a body`).
  - 4 (public-content-privacy): R12 in `spec.md` reads "...a PDF link, and the phone number only when set." `discovery/privacy-and-security.md:9`: "The live resume publishes the owner's phone number and email." and `:21`: "The phone number and email were copied from the already-public resume into Site Settings; the owner may clear them and the site omits empty fields." Omission when empty is tested (`omits phone, email, links and empty sections when there is no data`). No code change; whether the phone stays public is the developer's call (open item in `discovery/open-questions.md`).
- Final verify: `pnpm test` passes (typecheck, lint, format, `node:test` 160 pass, Vitest 27 files / 106 tests). `pnpm build` passed on a retry (81/81 pages; the first attempt failed on a transient Notion read in the legacy route). Production server: `/resume`, `/`, `/portfolio`, `/portfolio/burnout`, `/cookbook` 200, `/blog` 308, no `X-Amz` or `amazonaws` in `/resume`. Parity with the live resume: title line, 861-character Profile (exact), 6 skill groups with 35 items, 3 job lines with periods and the DEPT role note, every experience line including the 16 bullets, education line, phone, email and PDF link all match; section order the same.
- Reviews (GPT-6 Luna): no unresolved findings after round 2; Disputes 2 to 4 accepted. Known gap, step 8 hardening (not fixed here): `safeUrl` in `lib/notion/blocks.ts` accepts `https://user:pass@host` links in body text.
- Developer decision at validation (2026-12-29): the phone number stays on the public resume as on the live page; it can be cleared in Site Settings.
- Not done: a browser pass (mobile, light and dark, keyboard).
- Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md`.
