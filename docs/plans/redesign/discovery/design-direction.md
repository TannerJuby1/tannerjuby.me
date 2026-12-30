# Discovery: Brand and design direction
Date: 2026-12-28      Status: active

## Question
What should the site look and feel like, and which of three explored directions does the owner approve?

## Evidence
- Owner inputs: tone words "minimal and precise", "playful", "warm and approachable"; dark-first; favourite colours dark green (Keswick, army green) with burnt orange and matching blues; the Noctis editor theme, especially its green and teal variants; pastel earthy palettes; a love of maps and topography. The cookbook uses the same system with warmer accents.
- Noctis palette read from the owner's OpenCode themes: primary `#40d4e7` on `#03191b`, azureus `#49ace9`, hibernus (light teal) `#e1eeef`.
- The 26 photos fall into mountains and snow, snow sports (snowmobile, snowboard), hiking and summits with dogs, mountain biking, travel (Kyoto, Tokyo, Ireland, a fjord) and family. Recurring colours: forest green outerwear, glacier blue, sunrise peach, orange packs and shirts.
- Three directions were rendered (HTML to PNG with headless Chrome) for home, portfolio, project, cookbook, recipe and resume in dark and light plus mobile: A Topo Dark, B Pastel Earth, C Field Notes. A reading pass fixed defects before showing them.

## Options considered
- **A Topo Dark:** green-black, mint and cyan accents, burnt orange highlights, contour-line motif, list-style portfolio.
- **B Pastel Earth:** moss-dark and cream-light, serif headlines, rounded, arch photo hero, stickers.
- **C Field Notes:** army-green bento grid, graph-paper grid, route and coordinates.

## Decision
Owner picked **A with B's dark green background**, dropped the photo strip ("I don't need the photo library"), made the nav **Portfolio, Cookbook, Resume**, and changed the hero headline from "Mountain obsessed" to **"Software engineer. Adventure enthusiast."**
- Tokens (dark): background `#18211d`, panel `#212c26`, line `#33433a`, text `#e6ede6`, muted `#9bb0a3`, mint `#49e9a6`, cyan `#40d4e7`, warm `#e0814f`. Fonts: Space Grotesk (text and headings), JetBrains Mono (labels).
- Home sections: hero, selected work (cards with topographic cover patterns), cookbook (four recipes), a resume card with "View resume" and "Download PDF".
- Avatar: the orange-shirt summit portrait (also the existing favicon), cropped square. Hero: sunrise lake first; **a looping slideshow when Site Settings holds two or more images, static for one**, editable in Notion. Seeded with lake, aspen ridge, ridge crest (landscapes, no people).
- Recipe UI: a sticky bar with the 1x / 1.5x / 2x / 3x control and a cook-mode switch with an "awake" indicator; scaled quantities highlighted; a note that baking times and pan sizes do not scale.

## Consequences
- The slideshow must pause on hover and focus, honor reduced motion, and render the first slide on the server for load speed.
- Images come from Notion as signed URLs, so they go through the image pipeline.
- The cookbook, portfolio and resume pages inherit the same tokens; a light theme exists in the mockups and must be built.

## Open questions
- Slideshow interval (default about 6 s as a code constant) and whether it should be a Notion property.
- Contrast and focus states need checking when built.
- Cook mode's exact UI on small screens.

## Links
- `docs/design/index.html` (rendered mockups, with `mockups/` HTML sources and `renders/`); spec R1, R2, R11; steps/02.
