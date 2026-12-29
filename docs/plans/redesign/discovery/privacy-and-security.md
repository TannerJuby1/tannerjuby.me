# Discovery: Privacy and security
Date: 2026-12-28      Status: active

## Question
What personal data and secrets does this project touch, and how is each kept safe?

## Evidence
- 26 owner photos were dropped into `public/`, where they would be served as-is. 15 of the originals carried GPS coordinates; several show the owner's child.
- The live resume publishes the owner's phone number and email.
- The site needs a Notion token; a personal access token (PAT) acts as the owner, a connection only sees shared pages.
- `.env.local` was verified ignored: `git check-ignore` matches `.gitignore`, the file is untracked, absent from history, and mode `-rw-------`. Only the first four characters of the token were ever printed.

## Options considered
- Serve originals: rejected (GPS).
- Strip metadata and resize (chosen): `sharp` re-encodes to WebP, and `next/image` re-encodes again for what the site serves.

## Decision
- Originals moved to gitignored `source-photos/originals/`; sanitized 2000 px WebP copies in `source-photos/web/`, verified with sharp metadata (no EXIF, XMP, IPTC or ICC). Only photos a design uses are copied into `public/`.
- No photo of the owner's child is published unless the owner says so; mockups and Notion uploads use landscapes and solo portraits.
- Avatar and hero were uploaded to Notion as sanitized JPEGs. Anything served from Notion goes through `next/image`, which strips metadata even if a future upload carries it.
- The phone number and email were copied from the already-public resume into Site Settings; the owner may clear them and the site omits empty fields.
- The CMS stays private (outside the public tree, never shared to the web); the site reads it with a read-only connection. The token is `NOTION_TOKEN`, server-only (no `NEXT_PUBLIC_`), never pasted into chat, set in `.env.local` and in Vercel. The PAT is not used in production.
- Webhook endpoint (step 13) verifies Notion's signature and a manual refresh route needs a secret.

## Consequences
- A check for metadata in `public/` should run in CI or the pre-commit step (not built yet).
- Policies `public-content-privacy`, `read-only-site-token` (pack `notion`) and `secrets-stay-on-the-server` (pack `nextjs`) encode these rules for future projects.

## Open questions
- Whether to keep the phone number public.

## Links
- spec R14; design.md decisions 2 and 9; `.env.example`; `.gitignore`.
