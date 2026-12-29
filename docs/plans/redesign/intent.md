# Intent: redesign
StoryId: none

## Why
The site is a fork of a Notion-powered starter with minimal branding: the owner's public Notion home page *is* the site home, and it reads like a template. The owner wants a modern, sleek software-engineer portfolio that fits their personality (outdoors, family, sourdough, precise engineering), while keeping Notion as the CMS so adding a page in Notion still adds a page on the site. The cookbook is the most used part and is weak: only saved tabs, no search or filters, free-text ingredients that cannot be scaled, and no way to keep a phone awake while cooking. Content updates also feel slow (a double refresh). Beyond this release, the content should be structured so features like "find a recipe from what I have" and "add ingredients to Reminders" are possible without another restructure.

## Who it is for
- The owner: wants to write in Notion, never touch code to publish, and keep costs near zero.
- Visitors: hiring managers and peers reading the portfolio and resume; friends and family using the recipes in a kitchen, on a phone.

## What done looks like
- A new brand and design the owner has approved in mockups (done: Topo Dark, moss background).
- Portfolio, Cookbook and Resume pages plus a home page, all driven by Notion, on `tannerjuby.me`, with every previously published URL still working.
- Cookbook search and filters; recipe pages with 1x/1.5x/2x/3x ingredient scaling and a cook mode that keeps the screen awake.
- An edit in Notion is visible on the next visit without a redeploy.
- Notion read through the official API only; no per-visit Notion calls; the legacy renderer and old public Notion tree retired.
- Hosting and Notion costs stay at the free tiers.

## Worries
- Breaking the live site, its URLs or its search ranking (an existing sitemap bug already hides four recipes).
- Privacy: GPS in photos, the owner's child in photos, a public phone number, an API token.
- Over-building: this started as a restyle and grew into a data model; keep each step small and verified.
- Notion Free-plan limits (rate, webhooks) not fully verified yet.
- Losing the ease of writing recipes in Notion after structuring ingredients.

## Size check
Looks like an epic (several capabilities: brand, CMS restructure, API migration, cookbook features, delivery pipeline). Kept as one plan because `/sdlc-plan-epic` does not exist yet; the master plan marks the seams where it would split into stories.

Approved: pending review (decisions were approved in conversation on 2026-12-28; this document awaits the owner's read-through)
