// Generates docs/design/step13-options.html (a design-review document, not app code).
// Run after terrain.mjs: node scripts/design/step13/build.mjs, then run oxfmt on the output (docs/design/step13-options.html).
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashStr, proceduralSvg } from './contour.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const outFile = join(here, '../../../docs/design/step13-options.html')
const topoDir = join(here, '../../../docs/design/topo')
const terrain = JSON.parse(
  await readFile(join(here, 'terrain-results.json'), 'utf8')
)

// ---------- colour maths (WCAG 2.x) ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lin = (c) =>
  (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const lum = (h) => {
  const [r, g, b] = rgb(h).map(lin)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratioN = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const R = (a, b) => `${ratioN(a, b).toFixed(2)}:1`
const blend = (fg, alpha, bg) => {
  const f = rgb(fg)
  const g = rgb(bg)
  return (
    '#' +
    f
      .map((c, i) =>
        Math.round(c * alpha + g[i] * (1 - alpha))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
const grade = (a, b) => {
  const r = ratioN(a, b)
  return r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'large/UI only' : 'fails'
}
const sw = (c) =>
  `<i class="sw" style="background:${c}" aria-hidden="true"></i>`
const cr = (a, b) =>
  `<span class="ratio ${ratioN(a, b) >= 4.5 ? 'ok' : ratioN(a, b) >= 3 ? 'mid' : 'bad'}">${R(a, b)}</span>`

const D = {
  bg: '#18211d',
  card: '#212c26',
  line: '#33433a',
  text: '#e6ede6',
  mute: '#9bb0a3',
  acc: '#49e9a6',
  cy: '#40d4e7',
  or: '#e0814f'
}
const L = {
  bg: '#eef3ee',
  card: '#fbfdfb',
  line: '#cbd9ce',
  text: '#12302a',
  mute: '#5b786d',
  acc: '#0e7a54',
  cy: '#0a8aa0',
  or: '#b95a26'
}
const LIGHT_PHOTO_DARKEST = '#cbdad2' // darkest area of the placeholder photo gradient in light mode

// ---------- terrain symbols ----------
const terrainSvg = {}
for (const t of terrain) {
  if (!t.ok) continue
  const raw = await readFile(join(topoDir, `${t.id}.svg`), 'utf8')
  terrainSvg[t.id] = raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
}
const defs = Object.entries(terrainSvg)
  .map(
    ([id, inner]) =>
      `<g id="t-${id}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`
  )
  .join('\n')
const useTopo = (id, cls = '') =>
  `<svg class="topo ${cls}" viewBox="0 0 512 288" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><use href="#t-${id}"/></svg>`

// ---------- procedural contours ----------
const proc = (
  seed,
  {
    W = 320,
    H = 180,
    levels = 12,
    w = 64,
    h = 36,
    base = 2.5,
    octaves = 3
  } = {},
  cls = ''
) => {
  const p = proceduralSvg({ seed, W, H, levels, w, h, base, octaves })
  return `<svg class="topo ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${p.minor}" stroke-width="0.9" vector-effect="non-scaling-stroke"/><path d="${p.index}" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg>`
}
const procPage = (seed, cls) =>
  proc(seed, { W: 640, H: 360, w: 96, h: 54, levels: 18, base: 2.2 }, cls)
const procTile = (title, cls = 'tile') =>
  proc(
    hashStr(title),
    { W: 320, H: 200, w: 56, h: 35, levels: 10, base: 2 },
    cls
  )

// ---------- shared pieces ----------
const e = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const TAGS = {
  recipe: ['Dinner', 'Pasta', 'Italian'],
  project: ['React', 'Storybook', 'Architecture']
}
const EMOJI = [
  ['Sourdough', '🍞'],
  ['Dessert', '🍰'],
  ['Soup', '🍲'],
  ['Fish', '🐟'],
  ['Beef', '🥩'],
  ['Chicken', '🍗'],
  ['Pasta', '🍝'],
  ['Pork', '🥓'],
  ['Breakfast', '🥞'],
  ['Smoker', '🔥'],
  ['Crock Pot', '🍲'],
  ['Side', '🥗'],
  ['Baking', '🧁']
]
const emojiFor = (tags, title = '') => {
  const hay = [...tags, title].join(' ').toLowerCase()
  for (const [k, v] of EMOJI) if (hay.includes(k.toLowerCase())) return v
  return '🍽️'
}
const photo = (n = 0, label = 'Photo (from Notion)') =>
  `<div class="photo p${n}" role="img" aria-label="Placeholder gradient standing in for a photo"><span>${label}</span></div>`

const opt = (letter, title, desc, trade, rec) => `
  <header class="opt-head">
    <h4><span class="letter">${letter}</span> ${title}${rec ? ' <span class="rec">Recommended</span>' : ''}</h4>
    <p>${desc}</p>
    <p class="trade"><b>Trade-off:</b> ${trade}</p>
  </header>`

// ================= SECTION 1: hero contrast =================
const heroOpts = [
  {
    id: 'cur',
    name: 'Current',
    color: '#868e96',
    weight: 400,
    note: 'Mantine <code>dimmed</code> (gray-6)'
  },
  { id: 'a', name: 'A', color: '#3b5247', weight: 400 },
  { id: 'b', name: 'B', color: '#4a6358', weight: 400 },
  { id: 'c', name: 'C', color: '#5b786d', weight: 600 }
]
const hero = (theme, o) => {
  const dark = theme === 'dark'
  const sub = dark ? D.mute : o.color
  const w = dark ? 400 : o.weight
  return `<div class="hero t-${theme}" style="--hs:${sub};--hw:${w}">
    <div class="herobg" aria-hidden="true"></div>
    ${useTopo('berthoud-pass', 'abs')}
    <div class="herotxt">
      <span class="eyebrow">Software engineer · Denver, Colorado</span>
      <h5>Software engineer. <em>Adventure enthusiast.</em></h5>
      <p class="hs">I build thoughtful software and spend the rest of my time in the Rockies and the kitchen.</p>
      <p class="hs small">📍 Arvada, Colorado</p>
      <p class="hs small">Currently: Dialing in sourdough and chasing powder.</p>
    </div>
  </div>`
}
const s1 = () => {
  const rows = heroOpts
    .map((o) => {
      const l = o.color
      return `<tr><td>${o.name === 'Current' ? 'Current' : 'Option ' + o.name}</td><td>${sw(l)}<code>${l}</code></td>
      <td>${cr(l, L.bg)} <small>${grade(l, L.bg)}</small></td><td>${cr(l, LIGHT_PHOTO_DARKEST)} <small>${grade(l, LIGHT_PHOTO_DARKEST)}</small></td></tr>`
    })
    .join('')
  const card = (o, rec, desc, trade) => `<article class="opt">
    ${o.id === 'cur' ? `<header class="opt-head"><h4><span class="letter cur">•</span> Current</h4><p>${o.note}, too light on the pale background: ${R(o.color, L.bg)}.</p></header>` : opt(o.name, desc[0], desc[1], trade, rec)}
    <div class="stack">${hero('light', o)}${hero('dark', o)}</div>
  </article>`
  return `<section id="s1">
  <h2><span class="num">1</span> Hero text contrast in light mode</h2>
  <p class="lead">The hero's secondary lines use Mantine <code>dimmed</code>, which is too light on the pale page. Each hero below sits on a placeholder photo gradient (not a personal photo) with terrain lines behind; dark mode is shown under each so you can see it is unaffected.</p>
  <div class="opts o4">
    ${card(heroOpts[0])}
    ${card(heroOpts[1], false, ['Darken only the hero', 'Secondary hero text becomes <code>#3b5247</code> (a one-off colour used just in the hero).'], 'strongest contrast, but it is a special case: other <code>dimmed</code> text on the site stays too light.')}
    ${card(heroOpts[2], true, ['Darken the site-wide muted token', 'Light-mode muted text becomes <code>#4a6358</code> everywhere <code>dimmed</code> is used (cards, meta, footers).'], 'touches every page, so it needs a quick visual pass on all of them, but one token fixes the whole site and AA holds even on the darkest part of the photo.')}
    ${card(heroOpts[3], false, ['Keep the mockup mute, add weight', "Use the mockup's <code>--mute #5b786d</code> and make the hero lines semibold."], 'closest to the approved mockup, but it is only ' + R('#5b786d', L.bg) + ' (below AA for body-size text); weight helps legibility, not the measured ratio.')}
  </div>
  <div class="scroll"><table class="tbl"><caption>Measured contrast of the secondary hero text</caption><thead><tr><th>Option</th><th>Colour</th><th>on page <code>#eef3ee</code></th><th>on darkest photo area <code>${LIGHT_PHOTO_DARKEST}</code></th></tr></thead><tbody>${rows}</tbody></table></div>
</section>`
}

// ================= SECTION 2: chips =================
const chipsCss = {
  cur: { bg: blend(D.acc, 0.1, D.card), fg: D.acc, bd: 'transparent' },
  A: { bg: '#27402f', fg: D.acc, bd: '#3b5e4a' },
  B: { bg: '#2f5a45', fg: '#e6f5ec', bd: 'transparent' },
  C: { bg: 'transparent', fg: D.acc, bd: blend(D.acc, 0.55, D.card) },
  D: { bg: '#2f5a45', fg: '#e6f5ec', bd: 'transparent' }
}
const chipSel = {
  cur: { bg: blend(D.acc, 0.2, D.card), fg: D.acc, bd: 'transparent' },
  A: { bg: '#335c45', fg: D.acc, bd: D.acc },
  B: { bg: '#3e7f5d', fg: '#ffffff', bd: 'transparent' },
  C: { bg: blend(D.acc, 0.18, D.card), fg: D.acc, bd: D.acc },
  D: { bg: D.acc, fg: '#04231a', bd: 'transparent' }
}
const chip = (k, label, sel = false) => {
  const c = (sel ? chipSel : chipsCss)[k]
  const bd = c.bd === 'transparent' ? 'transparent' : c.bd
  return `<span class="chip" style="background:${c.bg};color:${c.fg};border-color:${bd}">${sel ? '✓ ' : ''}${label}</span>`
}
const lightChip = (label, sel = false) =>
  `<span class="chip" style="background:${sel ? '#0e7a54' : '#cfe5d8'};color:${sel ? '#fff' : '#0e7a54'};border-color:transparent">${sel ? '✓ ' : ''}${label}</span>`
const chipPanel = (k) => `<div class="chiprows">
  <div class="surface t-dark" style="background:${D.card}"><small>on card</small><div class="chips">${chip(k, 'Dinner')}${chip(k, 'Pasta')}${chip(k, 'Italian')}${chip(k, 'Dessert', true)}</div></div>
  <div class="surface t-dark" style="background:${D.bg}"><small>on page</small><div class="chips">${chip(k, 'Dinner')}${chip(k, 'Pasta')}${chip(k, 'Italian')}${chip(k, 'Dessert', true)}</div></div>
  <div class="surface t-light" style="background:${L.card}"><small>light mode, today</small><div class="chips">${lightChip('Dinner')}${lightChip('Pasta')}${lightChip('Dessert', true)}</div></div>
</div>`
const s2 = () => {
  const fillCard = (k, sel = false) => (sel ? chipSel : chipsCss)[k].bg
  const m = (k) => {
    const c = chipsCss[k]
    if (k === 'C')
      return `<li>border vs card ${sw(c.bd)} ${cr(c.bd, D.card)}</li><li>text ${sw(c.fg)} vs card ${cr(c.fg, D.card)}</li>`
    return `<li>fill vs card ${sw(c.bg)} ${cr(c.bg, D.card)} · vs page ${cr(c.bg, D.bg)}</li><li>text ${sw(c.fg)} on fill ${cr(c.fg, c.bg)}</li>`
  }
  const sm = (k) => {
    const c = chipSel[k]
    return `<li>selected: fill ${sw(c.bg)} vs card ${cr(c.bg === 'transparent' ? D.card : c.bg, D.card)}${c.bd !== 'transparent' ? `, border ${cr(c.bd, D.card)}` : ''}, text on fill ${cr(c.fg, c.bg)}</li>`
  }
  const col = (k, title, desc, trade, rec, extra = '') =>
    `<article class="opt">${opt(k, title, desc, trade, rec)}${chipPanel(k)}<ul class="m">${m(k === 'D' ? 'B' : k)}${sm(k)}${extra}</ul></article>`
  const curBg = chipsCss.cur.bg
  const cur = `<article class="opt"><header class="opt-head"><h4><span class="letter cur">•</span> Current</h4><p>Mantine light-variant badge: mint at about 10% alpha, so the fill is almost the card colour.</p></header>${chipPanel('cur')}<ul class="m"><li>fill ${sw(curBg)} vs card ${cr(curBg, D.card)} (invisible)</li><li>text ${sw(D.acc)} on fill ${cr(D.acc, curBg)}</li></ul></article>`
  const lightM = `<li>Light mode for reference: fill ${sw('#cfe5d8')} vs card ${cr('#cfe5d8', L.card)}, text ${sw('#0e7a54')} on fill ${cr('#0e7a54', '#cfe5d8')}</li>`
  void fillCard
  return `<section id="s2">
  <h2><span class="num">2</span> Chips in dark mode</h2>
  <p class="lead">The dark-mode chip fill is almost the same colour as the card, so the shape disappears. Each panel shows resting chips (Dinner, Pasta, Italian) and one selected chip (Dessert) on the card and on the page, with the light-mode chip beneath.</p>
  <div class="opts o3">${cur}
  ${col('A', 'Tinted fill from the mockup tokens', 'bg <code>#27402f</code>, text <code>#49e9a6</code>, 1px <code>#3b5e4a</code> border.', 'keeps the mint look from the mockups, but the fill is only a little lighter than the card, so the border does the work.')}
  ${col('B', 'Lighter green fill (light mode inverted)', 'bg <code>#2f5a45</code>, text <code>#e6f5ec</code>.', 'clearly visible on card and page, mirrors the light-mode chip; chips become a stronger visual element, and text is no longer mint.')}
  ${col('C', 'Outlined chips', 'Transparent fill, 1px mint border at 55%, mint text.', 'lightest touch and prints well, but outlines look like buttons and the border alone is the only shape cue.')}
  ${col('D', 'B resting, solid mint when selected', 'Resting chips use option B; active or selected chips switch to solid mint with dark ink <code>#04231a</code>.', 'the clearest on/off state for filters at the cost of one more chip style to maintain.', true)}</div>
  <ul class="m wide">${lightM}</ul>
</section>`
}

// ================= SECTION 3: accent balance =================
const opt3 = {
  A: { name: 'Light touch', cls: 'oa' },
  B: { name: 'Balanced', cls: 'ob' },
  C: { name: 'Bold', cls: 'oc' }
}
const strip = (theme, k) => {
  const m = opt3[k]
  return `<div class="strip t-${theme} ${m.cls}">
  <div class="s-head"><b>Tanner Juby</b><span class="nav"><a>Portfolio</a><a>Cookbook</a><a>Resume</a></span><span class="badge-or">● Open to work</span></div>
  <div class="s-hero">
    <span class="s-eyebrow">Software engineer · Denver</span>
    <h5>Software engineer. <em>Adventure enthusiast.</em></h5>
    <div class="s-btns"><a class="b-p">See my work →</a><a class="b-s">Open project</a><a class="b-s">Source</a><a class="b-s">PDF</a><a class="b-f">Filters <b class="cnt">2</b></a></div>
    <p class="s-p">Built with <a class="lnk">Storybook</a> · <a class="lnk focus">keyboard focus</a></p>
  </div>
  <div class="s-cards">
    <div class="s-card ${k === 'C' ? 'hov' : ''}"><div class="s-cover">${procTile('Atomic Components', 'tile')}<span>A</span></div>
      <b>Atomic Components</b><div class="chips"><span class="tg ty">Library</span>${TAGS.project.map((t) => `<span class="tg t2">${t}</span>`).join('')}</div></div>
    <div class="s-card"><div class="s-cover rc"><span>🍝</span></div>
      <b>Creamy Bacon Carbonara</b><div class="chips"><span class="tg t1">Dinner</span><span class="tg t1">Pasta</span><span class="tg t2">Italian</span></div>
      <div class="s-qty"><span class="step">1</span> Add <span class="qty">2 ½ cups</span> pasta water</div></div>
  </div>
</div>`
}
const accRow = (name, d, l) => `<tr><td>${name}</td>
  <td>${sw(d)}<code>${d}</code></td><td>${cr(d, D.bg)}</td><td>${cr(d, D.card)}</td>
  <td>${sw(l)}<code>${l}</code></td><td>${cr(l, L.bg)}</td><td>${cr(l, L.card)}</td></tr>`
const s3 = () => {
  const col = (
    k,
    desc,
    trade,
    rules,
    rec
  ) => `<article class="opt">${opt(k, `${opt3[k].name}`, desc, trade, rec)}
    <div class="stack">${strip('dark', k)}${strip('light', k)}</div><ul class="rules">${rules.map((r) => `<li>${r}</li>`).join('')}</ul></article>`
  return `<section id="s3">
  <h2><span class="num">3</span> Accent balance</h2>
  <p class="lead">Green stays primary in all three. Rule of thumb for every option: <b>green = primary actions and primary tags; orange = secondary actions and emphasis; cyan = links, info and second-family tags.</b> Each strip is a miniature home page (header, hero, one project card, one recipe card, a button row) in dark and light.</p>
  <div class="opts o3">
  ${col('A', 'Orange for secondary buttons (Open project, Source, PDF), the active-filter count and the open-to-work badge. Cyan for links in body text and for "Type" chips on projects.', 'calmest and easiest to keep consistent; tag families are not distinguished, so every tag stays green.', ['Orange: secondary buttons, filter count, open-to-work badge', 'Cyan: body links, project "Type" chip', 'Everything else stays green'], true)}
  ${col('B', 'A plus orange section eyebrows and scaled ingredient quantities. Cyan for the second tag family: recipe cuisine/ingredient tags and project technology tags (Dinner/Dessert stay green).', 'gives tag families meaning (course vs cuisine, type vs technology), but more places to remember which colour applies.', ['A, plus orange eyebrows and scaled quantities', 'Green tags = course/primary family; cyan tags = cuisine, ingredient, technology', 'Orange stays rare enough to read as emphasis'], false)}
  ${col('C', 'B plus orange card hover borders and numbered recipe steps. Cyan focus rings (keyboard).', 'the most personality and the clearest keyboard focus; a lot of colour in one view, and orange small text is the weakest contrast on light.', ['B, plus orange hover border and numbered steps', 'Cyan focus ring on interactive elements', 'Most colourful; review on a text-heavy recipe page before choosing'], false)}</div>
  <div class="scroll"><table class="tbl"><caption>Accent contrast (text-size use), measured against each theme's page and card background</caption><thead><tr><th>Accent</th><th colspan="3">Dark</th><th colspan="3">Light</th></tr><tr><th></th><th>colour</th><th>on bg <code>${D.bg}</code></th><th>on card <code>${D.card}</code></th><th>colour</th><th>on bg <code>${L.bg}</code></th><th>on card <code>${L.card}</code></th></tr></thead><tbody>
  ${accRow('Green (primary)', D.acc, L.acc)}${accRow('Orange (secondary)', D.or, L.or)}${accRow('Cyan (tertiary)', D.cy, L.cy)}</tbody></table></div>
  <p class="note">Green and cyan pass AA in both themes. The orange in light mode (<code>${L.or}</code>) is ${R(L.or, L.bg)} on the page: usable for buttons and bold or large text, but small orange body text would need the darker <code>ember[8] #8f441b</code> (${R('#8f441b', L.bg)}).</p>
</section>`
}

// ================= SECTION 4: topographic lines =================
const kmWindow = (lat) => {
  const mpp = (156543.03 * Math.cos((lat * Math.PI) / 180)) / 2 ** 11
  return [Math.round((1024 * mpp) / 1000), Math.round((576 * mpp) / 1000)]
}
const placeBlock = (t) => {
  if (!t.ok)
    return `<article class="place"><h5>${t.name}</h5><p class="bad">Could not be generated: ${e(t.error)}</p></article>`
  const [kw, kh] = kmWindow(t.lat)
  return `<article class="place"><h5>${t.name} <small>${t.lat}°N, ${Math.abs(t.lon)}°W</small></h5>
  <p class="stats">Elevation <b>${t.min.toLocaleString('en-US')}–${t.max.toLocaleString('en-US')} m</b> · contour interval <b>${t.interval} m</b> (index line every ${t.interval * 5} m) · ${t.levels} levels · window ≈ ${kw}×${kh} km · <code>topo/${t.id}.svg</code> ${(t.bytes / 1024).toFixed(0)} KB</p>
  <div class="trio">
    <figure class="t-dark samp raw">${useTopo(t.id, 'abs full')}<figcaption>raw lines</figcaption></figure>
    <figure class="t-dark samp cardsamp">${useTopo(t.id, 'abs')}<div class="ct"><b>Creamy Bacon Carbonara</b><span>Dinner · Pasta · Italian</span></div><figcaption>card background, 16%</figcaption></figure>
    <figure class="t-light samp herosamp">${useTopo(t.id, 'abs')}<div class="ct"><b>Software engineer.</b><span>Adventure enthusiast.</span></div><figcaption>hero/page background, 9% (light)</figcaption></figure>
  </div></article>`
}
const s4 = () => {
  const titles = [
    'Atomic Components',
    'Recipe Scaler',
    'Cookbook',
    'Resume Builder'
  ]
  return `<section id="s4">
  <h2><span class="num">4</span> Topographic lines</h2>
  <p class="lead">The mockups use faint contour lines behind pages and cards. Three ways to make them. All SVGs draw with <code>currentColor</code>, so one file works in both themes. Every sample below is decorative (<code>aria-hidden</code>).</p>

  <h3>Option A · Procedural contours <span class="tag">generated, no data</span></h3>
  <article class="opt wide">${opt('A', 'Contours from smooth noise', 'Marching squares over seeded noise; two seeds shown. Page-background version at 7% opacity, card-corner version at 18%.', 'tiny files and fully on-brand, but they are abstract: they do not mean anything.', false)}
    <div class="opts o2">
      ${[11, 42]
        .map(
          (seed) => `<div class="stack">
        <div class="surface t-dark pagebg" style="background:${D.bg}">${procPage(seed, 'abs full')}<p>page background, seed ${seed}, 7% (dark)</p></div>
        <div class="surface t-light pagebg" style="background:${L.bg}">${procPage(seed, 'abs full')}<p>page background, seed ${seed}, 7% (light)</p></div>
        <div class="surface t-dark cardc" style="background:${D.card}"><div class="corner">${procPage(seed + 100, 'abs')}</div><b>Creamy Bacon Carbonara</b><span>card corner, 18%</span></div></div>`
        )
        .join('')}
    </div></article>

  <h3>Option B · Real terrain contours <span class="tag">AWS terrain tiles</span></h3>
  <article class="opt wide">${opt('B', 'Contours of the places you love', 'Real elevation for five places, drawn at a fixed interval with a heavier index line every 5th contour.', 'meaningful and personal, but the lines are denser and busier than procedural ones, so opacity must stay low behind text; the generator and tiles are extra tooling.', false)}
    <div class="places">${terrain.map(placeBlock).join('')}</div>
    <p class="note">Terrain Tiles on AWS (Mapzen, USGS, NASA SRTM; public data). Tiles at zoom 11 stitched, cropped to 16:9, lightly smoothed.</p></article>

  <h3>Option C · Mixed <span class="tag">recommended</span></h3>
  <article class="opt wide">${opt('C', 'Real terrain for pages and hero, procedural per card', 'Real terrain behind the hero and page; every card gets its own procedural tile seeded by the item title, as in the mockup project covers.', 'a real, meaningful backdrop plus unique covers with no photos required; the card tiles are generated at build time and need a small seeded generator in the app.', true)}
    <div class="stack">
      <div class="hero t-dark mixhero"><div class="herobg" aria-hidden="true"></div>${useTopo('berthoud-pass', 'abs')}<div class="herotxt"><h5>Software engineer. <em>Adventure enthusiast.</em></h5><p class="hs">Real terrain (Berthoud Pass) behind the hero.</p></div></div>
      <div class="cardrow t-dark">${titles.map((t, i) => `<div class="s-card"><div class="s-cover c${i % 4}">${procTile(t)}<span>${t[0]}</span></div><b>${t}</b><small>Unique pattern per title</small></div>`).join('')}</div>
      <div class="cardrow t-light">${titles.map((t, i) => `<div class="s-card"><div class="s-cover c${i % 4}">${procTile(t)}<span>${t[0]}</span></div><b>${t}</b><small>Unique pattern per title</small></div>`).join('')}</div>
    </div></article>
</section>`
}

// ================= SECTION 5: RSS =================
const items = [
  [
    'Creamy Bacon Carbonara',
    'Recipe',
    'cookbook/creamy-bacon-carbonara',
    'Silky egg-and-cheese carbonara with crisp bacon. Dinner in 30 minutes.',
    'Mon, 14 Sep 2026'
  ],
  [
    'Atomic Components',
    'Project',
    'portfolio/atomic-components',
    'A React and Storybook component library built on atomic design.',
    'Tue, 02 Jun 2026'
  ],
  [
    'Sourdough Bread',
    'Recipe',
    'cookbook/sourdough-bread',
    'A reliable overnight sourdough loaf.',
    'Sun, 05 Apr 2026'
  ]
]
const xml = (lines) =>
  `<pre class="xml" tabindex="0" aria-label="Raw XML sample">${lines.map(e).join('\n')}</pre>`
const liveXml = xml([
  '<rss version="2.0">',
  '  <channel>',
  '    <title>Tanner Juby</title>',
  '    <link>https://tannerjuby.com</link>   <!-- wrong domain -->',
  '    <item>',
  '      <title>Resume</title>',
  '      <description>Tanner Juby Portfolio</description>',
  '      <link>https://tannerjuby.com/resume</link>',
  '    </item>',
  '    <item><title>Portfolio</title> … </item>',
  '    <item><title>Cookbook</title> … </item>   <!-- only 3 items -->',
  '  </channel>',
  '</rss>'
])
const fixedXml = xml([
  '<rss version="2.0">',
  '  <channel>',
  '    <title>Tanner Juby</title>',
  '    <link>https://tannerjuby.me</link>',
  ...items.flatMap(([t, , p, d, date]) => [
    '    <item>',
    `      <title>${t}</title>`,
    `      <link>https://tannerjuby.me/${p}</link>`,
    `      <description>${d}</description>`,
    `      <pubDate>${date}</pubDate>`,
    '    </item>'
  ]),
  '  </channel>',
  '</rss>'
])
const reader = (rows) =>
  `<div class="reader t-light" aria-label="Sample of what a feed reader shows"><div class="rh">Feed reader</div>${rows
    .map(
      ([t, k, , d, date]) =>
        `<div class="ri"><b>${t}</b><small>${k ? k + ' · ' : ''}${date || ''}</small><p>${d}</p></div>`
    )
    .join('')}</div>`
const browserFrame = (url, inner, theme = 'light') =>
  `<div class="browser t-${theme}"><div class="bar"><span></span><span></span><span></span><em>${url}</em></div><div class="bbody">${inner}</div></div>`
const styledFeed = `<div class="styledfeed"><h5>Tanner Juby · Recipes and projects</h5>
  <p class="blurb"><b>What is RSS?</b> A feed is a list of new things on this site that a feed reader can follow for you. No account, no algorithm.</p>
  <p class="hint">To subscribe, copy <code>tannerjuby.me/feed</code> into your feed reader.</p>
  ${items.map(([t, k, , d]) => `<div class="fi"><b>${t}</b><small>${k}</small><p>${d}</p></div>`).join('')}</div>`
const subscribePage = `<div class="styledfeed"><h5>Subscribe</h5>
  <p class="blurb"><b>What is RSS?</b> A way to follow new recipes and projects in a feed reader of your choice, without an account.</p>
  <ol class="how"><li>Pick a feed reader (for example Feedly, NetNewsWire or Inoreader).</li><li>Add <code>https://tannerjuby.me/feed.xml</code>.</li><li>New recipes and projects appear there.</li></ol>
  <p class="hint"><a class="btnlike">Copy feed URL</a> <a class="lnk">Open raw feed.xml</a></p></div>`
const foot = (link, theme = 'dark') =>
  `<div class="foot t-${theme}"><span>© 2026 Tanner Juby</span><span class="fl"><a>Portfolio</a><a>Cookbook</a><a>Resume</a>${link ? `<a class="rss">${link}</a>` : ''}</span></div>`
const s5 = () => `<section id="s5">
  <h2><span class="num">5</span> RSS feed</h2>
  <p class="lead">An RSS feed is an XML file that feed-reader apps poll to show new posts. It is not a page for people, so browsers display it as raw XML. <b>Today</b> the live feed (<code>/feed</code>) lists only three items (Resume, Portfolio, Cookbook gallery rows), and its links point at <code>tannerjuby.com</code>, the wrong domain.</p>
  <div class="opts o3">
    <article class="opt"><header class="opt-head"><h4><span class="letter cur">•</span> Current</h4><p>3 items, wrong domain, a raw XML page in browsers.</p></header>
      <h6>What a reader sees</h6>${reader([
        ['Resume', '', '', 'Tanner Juby Portfolio', 'today'],
        ['Portfolio', '', '', 'Tanner Juby Portfolio', 'today'],
        ['Cookbook', '', '', 'Tanner Juby Portfolio', 'today']
      ])}
      <h6>What a browser shows</h6>${browserFrame('tannerjuby.me/feed', liveXml)}<h6>Footer</h6>${foot('RSS')}</article>
    <article class="opt">${opt('A', 'Fix the content only', 'List recipes and projects newest first, with title, summary and the right <code>tannerjuby.me</code> URLs.', 'smallest change and correct for every reader app, but a browser still shows raw XML to a curious visitor.', false)}
      <h6>What a reader sees</h6>${reader(items)}<h6>What a browser shows</h6>${browserFrame('tannerjuby.me/feed', fixedXml)}<h6>Footer</h6>${foot('RSS')}</article>
    <article class="opt">${opt('B', 'A plus a styled page in browsers', 'An XSLT stylesheet turns the same feed into a readable page with a "What is RSS" blurb and a subscribe hint; feed readers still get clean XML.', 'one URL does both jobs, but XSLT support in browsers is being phased out (vendors have announced removal), so verify it works before relying on it.', false)}
      <h6>What a reader sees</h6>${reader(items)}<h6>What a browser shows</h6>${browserFrame('tannerjuby.me/feed', styledFeed)}<h6>Footer</h6>${foot('RSS')}</article>
    <article class="opt">${opt('C', 'A dedicated Subscribe page', '<code>/feed</code> becomes an explanatory page, <code>/feed.xml</code> is the raw XML, and the footer says "Subscribe". Includes A\'s content fixes.', 'works in every browser with no XSLT, and is friendly to non-technical visitors; the feed URL changes, so anyone subscribed to <code>/feed</code> needs a new link (very few, given the current feed).', true)}
      <h6>What a reader sees</h6>${reader(items)}<h6>What a browser shows</h6>${browserFrame('tannerjuby.me/feed', subscribePage)}${browserFrame('tannerjuby.me/feed.xml', fixedXml.replace(/(<pre[^>]*>)([^]*?)<\/pre>/, '$1$2</pre>'))}<h6>Footer</h6>${foot('Subscribe')}</article>
    <article class="opt">${opt('D', 'Remove RSS entirely', 'Delete the feed route and the footer link.', 'least to maintain; nobody can follow new recipes or projects in a reader, and old links return 404 unless redirected.', false)}
      <h6>What a reader sees</h6><div class="reader t-light"><div class="rh">Feed reader</div><div class="ri"><p>Nothing to subscribe to.</p></div></div><h6>What a browser shows</h6>${browserFrame('tannerjuby.me/feed', '<div class="styledfeed"><h5>404</h5><p class="hint">This page could not be found.</p></div>')}<h6>Footer</h6>${foot('')}</article>
  </div>
  <p class="note">Item titles, dates and summaries above are illustrative samples, not real feed data.</p>
</section>`

// ================= SECTION 6: pictures and emoji =================
const recipeCard = (theme, { img, title, tags, emoji }) => {
  const e1 = emojiFor(tags, title)
  const cover =
    img === 'photo'
      ? photo(1)
      : emoji
        ? `<div class="s-cover rc t0"><span class="emo" aria-hidden="true">${e1}</span></div>`
        : `<div class="s-cover tilebare">${procTile(title)}</div>`
  return `<div class="s-card">${cover}<b>${title}</b><div class="chips">${tags.map((t) => `<span class="tg t1">${t}</span>`).join('')}</div></div>`
}
const projectCard = (theme, { img, initial }) => {
  const cover =
    img === 'photo'
      ? photo(2)
      : `<div class="s-cover c0">${procTile('Atomic Components')}${initial ? '<span>A</span>' : ''}</div>`
  return `<div class="s-card">${cover}<b>Atomic Components</b><div class="chips">${TAGS.project.map((t) => `<span class="tg t2">${t}</span>`).join('')}</div></div>`
}
const pageHeader = (kind, banner) => {
  const title =
    kind === 'recipe' ? 'Creamy Bacon Carbonara' : 'Atomic Components'
  const tags = kind === 'recipe' ? TAGS.recipe : TAGS.project
  const facts =
    kind === 'recipe'
      ? 'Serves 4 · 30 min'
      : '<a class="b-s">Open project</a> <a class="b-s">Source</a>'
  return `<div class="pghead ${banner ? 'withbanner' : ''}">
    ${banner ? `<div class="banner">${photo(kind === 'recipe' ? 1 : 2, 'Banner photo 16:9')}<div class="fade"></div></div>` : `<div class="plainhead">${useTopo('snowy-range', 'abs')}</div>`}
    <div class="phtxt"><h5>${title}</h5><div class="chips">${tags.map((t) => `<span class="tg ${kind === 'recipe' ? 't1' : 't2'}">${t}</span>`).join('')}</div><p class="fx">${facts}</p></div></div>`
}
const s6col = (theme, k) => {
  const emoji = k !== 'A'
  const withPhotoCards = true
  void withPhotoCards
  const rc1 = recipeCard(theme, {
    img: 'photo',
    title: 'Sourdough Bread',
    tags: ['Sourdough', 'Baking'],
    emoji
  })
  const rc2 = recipeCard(theme, {
    img: 'none',
    title: 'Creamy Bacon Carbonara',
    tags: TAGS.recipe,
    emoji
  })
  const pc1 = projectCard(theme, {
    img: k === 'C' ? 'photo' : 'none',
    initial: emoji
  })
  const pc2 = projectCard(theme, { img: 'none', initial: emoji })
  return `<div class="t-${theme} s6box"><small class="cap">${theme} mode</small>
    <div class="cardrow">${rc1}${rc2}</div><div class="cardrow">${pc1}${pc2}</div>
    <small class="cap">Recipe page header</small>${pageHeader('recipe', k === 'C')}
    <small class="cap">Project page header</small>${pageHeader('project', k === 'C')}</div>`
}
const s6 = () => {
  const col = (k, title, desc, trade, rec) =>
    `<article class="opt">${opt(k, title, desc, trade, rec)}<div class="stack">${s6col('dark', k)}${s6col('light', k)}</div></article>`
  return `<section id="s6">
  <h2><span class="num">6</span> Pictures and emoji on cards and headers</h2>
  <p class="lead">The old site had a cover photo and an emoji icon on most recipe and project pages; the migrated CMS rows have neither (0 covers, 0 icons today). Gradients stand in for photos below; real photos would come from Notion. In each column the first recipe card has a photo, the second does not; the first project card has a photo only where the option allows.</p>
  <div class="legend"><b>Emoji mapping (from tags or title):</b> ${EMOJI.map(([k, v]) => `<span class="lg">${v} ${k}</span>`).join('')}<span class="lg">🍽️ default</span></div>
  <div class="opts o3">
  ${col('A', 'Covers only where a photo exists', 'Photos migrated from the old pages are used where present; everything else gets a plain topo tile with no emoji or initial.', 'least invention and honest to the content, but with 0 photos today every card looks the same.', false)}
  ${col('B', 'A plus emoji tiles and initials', "Recipes without a photo get a coloured topic-emoji tile; projects get a topo-pattern tile with the title's initial.", 'cards have character right away with no photos, but emoji are derived from tags and can occasionally guess wrong (and render differently per OS).', true)}
  ${col('C', 'B plus photo banners on pages', 'When a photo exists it becomes a 16:9 banner on the recipe and project page (topo gradient over its lower edge); cards show the photo when present.', 'the richest pages, but needs real photos and a tidy crop for each, and an extra image on every page to load and keep EXIF-free.', false)}</div>
</section>`
}

// ================= assemble =================
const css = `
:root{--head:'Space Grotesk',system-ui,sans-serif;--mono:'JetBrains Mono',ui-monospace,monospace}
.t-dark,html[data-theme=dark]{--bg:${D.bg};--card:${D.card};--line:${D.line};--text:${D.text};--mute:${D.mute};--acc:${D.acc};--ink:#04231a;--cy:${D.cy};--or:${D.or};--pmute:#9bb0a3;--g0:#27402f;--g0t:#49e9a6;--g1:#25394a;--g1t:#40d4e7;--g2:#45332a;--g2t:#e0966f;--g3:#2c4033;--g3t:#a9c7a1;--tb:#27402f;--tt:#49e9a6;color-scheme:dark}
.t-light,html[data-theme=light]{--bg:${L.bg};--card:${L.card};--line:${L.line};--text:${L.text};--mute:${L.mute};--acc:${L.acc};--ink:#fff;--cy:${L.cy};--or:${L.or};--pmute:#4a6358;--g0:#cfe5d8;--g0t:#0e7a54;--g1:#cde3ea;--g1t:#0a6c82;--g2:#f0dccb;--g2t:#b95a26;--g3:#d9e9dc;--g3t:#28664a;--tb:#cfe5d8;--tt:#0e7a54;color-scheme:light}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:110px}
body{margin:0;background:var(--bg);color:var(--text);font:400 16px/1.55 var(--head);overflow-x:hidden}
code{font:500 .85em var(--mono);background:color-mix(in srgb,var(--text) 9%,transparent);padding:1px 5px;border-radius:4px;overflow-wrap:anywhere}
a{color:var(--acc)}
.topbar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.topbar .row{max-width:1320px;margin:0 auto;padding:10px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.topbar b{font-size:15px}
.toc{display:flex;gap:4px 14px;overflow-x:auto;white-space:nowrap;font-size:14px;max-width:100%}
.toc a{color:var(--pmute);text-decoration:none;padding:4px 2px}
.toc a:hover,.toc a:focus-visible{color:var(--text);text-decoration:underline}
#theme{font:600 14px var(--head);background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer}
#theme:focus-visible,a:focus-visible,pre:focus-visible{outline:3px solid var(--cy);outline-offset:2px}
main{max-width:1320px;margin:0 auto;padding:24px 16px 80px}
h1{font-size:clamp(28px,5vw,44px);letter-spacing:-.03em;margin:.2em 0}
h2{font-size:clamp(24px,3.4vw,32px);letter-spacing:-.025em;margin:0 0 6px;display:flex;gap:12px;align-items:baseline}
h2 .num{font:600 14px var(--mono);color:var(--acc);border:1px solid var(--line);border-radius:6px;padding:2px 8px}
h3{margin:36px 0 8px;font-size:20px}
h4{margin:0 0 4px;font-size:17px}
h5{margin:0;font-size:inherit}
h6{margin:14px 0 6px;font:600 12px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--pmute)}
section{padding:36px 0;border-top:1px solid var(--line)}
.lead{max-width:80ch;color:var(--pmute);margin:.2em 0 20px}
.lead b{color:var(--text)}
.intro{max-width:80ch;color:var(--pmute)}
.tocbox{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));margin:20px 0 8px;padding:0;list-style:none}
.tocbox li{border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--card)}
.tocbox a{font-weight:600}
.tocbox span{display:block;color:var(--pmute);font-size:14px}
.opts{display:grid;gap:18px;align-items:start}
.o2{grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))}
.o3{grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
.o4{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}
.opt{min-width:0;border:1px solid var(--line);border-radius:14px;padding:14px;background:color-mix(in srgb,var(--card) 55%,transparent)}
.opt.wide{margin-bottom:16px}
.opt-head p{margin:2px 0;font-size:14px;color:var(--pmute)}
.opt-head .trade{color:var(--text)}
.letter{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:7px;background:var(--acc);color:var(--ink);font:700 14px var(--mono)}
.letter.cur{background:var(--line);color:var(--text)}
.rec{font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.05em;background:var(--g0);color:var(--g0t);padding:2px 8px;border-radius:999px;border:1px solid var(--g0t);vertical-align:2px;white-space:nowrap}
.tag{font:500 12px var(--mono);color:var(--pmute);margin-left:8px}
.stack{display:grid;gap:10px;margin-top:10px;min-width:0}
.sw{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid rgba(128,128,128,.6);vertical-align:-2px;margin-right:6px}
.ratio{font:600 13px var(--mono);padding:1px 6px;border-radius:5px;white-space:nowrap}
.ratio.ok{background:color-mix(in srgb,var(--acc) 22%,transparent)}
.ratio.mid{background:color-mix(in srgb,var(--or) 24%,transparent)}
.ratio.bad{background:color-mix(in srgb,#e5484d 30%,transparent)}
.m,.rules{font-size:13.5px;color:var(--pmute);padding-left:18px;margin:10px 0 0}
.m li,.rules li{margin:3px 0}
.m.wide{margin:12px 0}
.scroll{overflow-x:auto;margin-top:18px}
.tbl{border-collapse:collapse;width:100%;font-size:14px}
.tbl caption{text-align:left;font-weight:600;padding:4px 0 8px}
.tbl th,.tbl td{border-bottom:1px solid var(--line);padding:6px 10px;text-align:left;white-space:nowrap}
.tbl th{color:var(--pmute);font-weight:600}
.note{font-size:14px;color:var(--pmute);max-width:90ch}
.bad{color:#e5484d}
/* ---- hero mockup (section 1, 4) ---- */
.hero{position:relative;overflow:hidden;border-radius:12px;border:1px solid var(--line);isolation:isolate;min-height:200px}
.herobg{position:absolute;inset:0;z-index:-2}
.hero.t-light .herobg{background:radial-gradient(60% 80% at 80% 0%,#d4e4e6,transparent 70%),linear-gradient(180deg,#d4e4e6 0%,#dde9e0 45%,${L.bg} 100%)}
.hero.t-light .herobg::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:${LIGHT_PHOTO_DARKEST};clip-path:polygon(0 70%,18% 30%,30% 55%,48% 10%,66% 50%,82% 25%,100% 60%,100% 100%,0 100%);opacity:.55}
.hero.t-dark .herobg{background:radial-gradient(60% 80% at 80% 0%,#1d3a3f,transparent 70%),linear-gradient(180deg,#10201f 0%,#18211d 100%)}
.hero.t-dark .herobg::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:#1c2b25;clip-path:polygon(0 70%,18% 30%,30% 55%,48% 10%,66% 50%,82% 25%,100% 60%,100% 100%,0 100%);opacity:.7}
.hero .topo{color:var(--text);opacity:.1;z-index:-1}
.herotxt{padding:22px 18px;position:relative}
.hero h5{font:700 clamp(20px,3.2vw,26px)/1.15 var(--head);letter-spacing:-.025em;color:var(--text);margin:6px 0}
.hero h5 em{font-style:normal;color:var(--acc)}
.hero .eyebrow{font:500 11px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--acc)}
.hs{color:var(--hs,var(--mute));font-weight:var(--hw,400);margin:4px 0;font-size:15px}
.hs.small{font-size:13.5px}
.mixhero{min-height:150px}
/* ---- surfaces and topo ---- */
.topo{pointer-events:none}
.topo.abs{position:absolute;inset:0;width:100%;height:100%}
.surface{position:relative;border:1px solid var(--line);border-radius:10px;padding:10px 12px;overflow:hidden;color:var(--text)}
.surface small{display:block;color:var(--mute);font-size:12px;margin-bottom:6px}
.chiprows{display:grid;gap:8px;margin-top:10px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{font:500 12px var(--mono);padding:3px 9px;border-radius:6px;border:1px solid}
.pagebg{min-height:110px;margin-top:8px}
.pagebg .topo{color:var(--acc);opacity:.07}
.pagebg p{position:relative;margin:0;color:var(--mute);font-size:13px}
.cardc{min-height:100px;margin-top:8px}
.cardc b,.cardc span{position:relative;display:block}
.cardc span{color:var(--mute);font-size:13px}
.corner{position:absolute;right:-20%;top:-35%;width:90%;aspect-ratio:16/9;mask-image:radial-gradient(closest-side,#000 40%,transparent);-webkit-mask-image:radial-gradient(closest-side,#000 40%,transparent)}
.cardc .corner .topo,.cardsamp .corner .topo{color:var(--acc);opacity:.18}
.places{display:grid;gap:20px;margin-top:12px}
.place h5{font-size:16px}.place h5 small{color:var(--pmute);font:500 12px var(--mono);margin-left:6px}
.stats{font-size:13.5px;color:var(--pmute);margin:4px 0 8px}.stats b{color:var(--text)}
.trio{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}
.samp{position:relative;margin:0;aspect-ratio:16/9;border-radius:10px;border:1px solid var(--line);overflow:hidden;background:var(--bg);color:var(--text)}
.samp figcaption{position:absolute;left:8px;bottom:6px;font:500 11px var(--mono);color:var(--mute);z-index:2}
.samp.raw{background:${D.card}}.samp.raw .topo{color:${D.acc};opacity:1}
.cardsamp{background:${D.card}}.cardsamp>.topo{color:${D.acc};opacity:.16}
.samp.raw figcaption{background:rgba(24,33,29,.8);padding:1px 6px;border-radius:4px;color:${D.text}}
.herosamp{background:linear-gradient(180deg,#d4e4e6,${L.bg})}
.herosamp .topo{color:${L.text};opacity:.09}
.samp .ct{position:relative;padding:14px;z-index:1}.samp .ct b{display:block;font-size:15px}.samp .ct span{color:var(--mute);font-size:12.5px}
.herosamp .ct b{font-size:17px}
.legend{font-size:14px;color:var(--pmute);margin:0 0 16px}
.lg{display:inline-block;margin:2px 10px 2px 0;white-space:nowrap}
/* ---- strips (section 3) ---- */
.strip{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:10px;font-size:13px;overflow:hidden;min-width:0}
.s-head{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;padding-bottom:8px;border-bottom:1px solid var(--line)}
.s-head .nav{display:flex;gap:10px;color:var(--mute);flex:1}
.s-head a{cursor:default}
.nav a{color:var(--mute)}
.badge-or{font:600 11px var(--mono);color:var(--or);border:1px solid var(--or);border-radius:999px;padding:1px 8px}
.s-hero{padding:14px 0}
.s-eyebrow{font:500 10.5px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--eye)}
.s-hero h5{font:700 20px/1.15 var(--head);letter-spacing:-.025em;margin:4px 0 10px}.s-hero h5 em{font-style:normal;color:var(--acc)}
.s-btns{display:flex;gap:6px;flex-wrap:wrap}
.s-btns a,.b-s{font:600 12px var(--head);padding:5px 11px;border-radius:8px;cursor:default;display:inline-block}
.b-p{background:var(--acc);color:var(--ink)}
.b-s{color:var(--sec);border:1px solid var(--sec)}
.b-f{color:var(--text);border:1px solid var(--line)}
.cnt{background:var(--or);color:#fff;border-radius:999px;padding:0 6px;font-size:11px}
.t-light .cnt{color:#fff}
.t-dark .cnt{color:#2a1608}
.s-p{margin:10px 0 0;color:var(--mute)}
.lnk{color:var(--lnk);text-decoration:underline}
.lnk.focus{outline:2px solid var(--focus);outline-offset:2px;border-radius:3px}
.s-cards{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}
.s-card{min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:8px;overflow:hidden;position:relative}
.s-card b{display:block;margin:6px 0 4px;font-size:13px}
.s-card small{color:var(--mute);font-size:11.5px}
.s-card.hov{border-color:var(--hov)}
.s-card.hov::after{content:"hover";position:absolute;top:6px;right:8px;font:500 9px var(--mono);color:var(--hov);background:var(--card);padding:0 4px;border-radius:4px}
.s-cover{position:relative;aspect-ratio:16/9;border-radius:7px;overflow:hidden;display:grid;place-items:center;background:var(--g0);color:var(--g0t)}
.s-cover .topo{position:absolute;inset:0;width:100%;height:100%;opacity:.5}
.s-cover span{position:relative;font:700 28px var(--head);opacity:.9}
.s-cover .emo{font-size:30px;opacity:1}
.s-cover.rc{background:var(--g2);color:var(--g2t)}
.s-cover.t0{background:var(--g0)}
.s-cover.c1{background:var(--g1);color:var(--g1t)}.s-cover.c2{background:var(--g2);color:var(--g2t)}.s-cover.c3{background:var(--g3);color:var(--g3t)}
.s-cover.tilebare{background:var(--g3);color:var(--g3t)}
.tg{font:500 10.5px var(--mono);padding:2px 7px;border-radius:6px;background:var(--tb);color:var(--tt)}
.tg.t1{background:var(--g0);color:var(--g0t)}
.tg.t2{background:var(--tag2bg);color:var(--tag2fg)}
.tg.ty{background:var(--g1);color:var(--g1t)}
.s-qty{margin-top:8px;color:var(--mute);font-size:12px}
.qty{color:var(--qty);font-weight:600}
.step{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--stepbg);color:var(--stepfg);font:600 11px var(--mono)}
.oa{--sec:var(--or);--eye:var(--acc);--lnk:var(--cy);--qty:var(--text);--hov:var(--line);--focus:var(--acc);--tag2bg:var(--g0);--tag2fg:var(--g0t);--stepbg:var(--acc);--stepfg:var(--ink)}
.ob{--sec:var(--or);--eye:var(--or);--lnk:var(--cy);--qty:var(--or);--hov:var(--line);--focus:var(--acc);--tag2bg:var(--g1);--tag2fg:var(--g1t);--stepbg:var(--acc);--stepfg:var(--ink)}
.oc{--sec:var(--or);--eye:var(--or);--lnk:var(--cy);--qty:var(--or);--hov:var(--or);--focus:var(--cy);--tag2bg:var(--g1);--tag2fg:var(--g1t);--stepbg:var(--or);--stepfg:#fff}
.t-dark.oc{--stepfg:#2a1608}
/* ---- RSS (section 5) ---- */
.xml{margin:0;font:400 11px/1.5 var(--mono);white-space:pre;overflow:auto;max-height:260px;color:var(--text)}
.reader{border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);overflow:hidden}
.rh{font:600 12px var(--mono);padding:6px 10px;border-bottom:1px solid var(--line);color:var(--mute)}
.ri{padding:8px 10px;border-bottom:1px solid var(--line);font-size:13px}.ri:last-child{border-bottom:0}
.ri b{display:block}.ri small{color:var(--mute)}.ri p{margin:2px 0 0;color:var(--mute)}
.browser{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg);color:var(--text);margin-bottom:8px}
.bar{display:flex;gap:5px;align-items:center;padding:6px 10px;background:var(--card);border-bottom:1px solid var(--line)}
.bar span{width:8px;height:8px;border-radius:50%;background:var(--line)}
.bar em{font:500 11px var(--mono);color:var(--mute);margin-left:8px;overflow-wrap:anywhere}
.bbody{padding:10px;min-width:0}
.styledfeed h5{font:700 17px var(--head);margin-bottom:6px}
.styledfeed p{margin:6px 0;font-size:13px;color:var(--mute)}
.blurb{background:var(--g0);color:var(--g0t)!important;padding:8px 10px;border-radius:8px}
.fi{border-top:1px solid var(--line);padding:6px 0;font-size:13px}.fi small{color:var(--mute);margin-left:6px}
.how{font-size:13px;color:var(--mute);padding-left:20px}
.btnlike{background:var(--acc);color:var(--ink);padding:4px 10px;border-radius:8px;font-weight:600;font-size:12px}
.foot{display:flex;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--mute);padding:10px 12px;font-size:13px}
.fl{display:flex;gap:12px;flex-wrap:wrap}.fl a{color:var(--mute);text-decoration:none}.fl a.rss{color:var(--acc);font-weight:600}
/* ---- section 6 ---- */
.s6box{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:10px;min-width:0}
.cap{display:block;font:500 11px var(--mono);color:var(--mute);margin:8px 0 4px;text-transform:uppercase;letter-spacing:.05em}
.cardrow{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));margin-bottom:8px}
.photo{position:relative;aspect-ratio:16/9;border-radius:7px;display:grid;place-items:end start;overflow:hidden;color:#fff}
.photo span{font:500 10px var(--mono);padding:4px 6px;background:rgba(0,0,0,.45);border-radius:0 6px 0 0}
.p1{background:radial-gradient(40% 60% at 25% 35%,#f3c26b,transparent 70%),linear-gradient(135deg,#a8643a,#5b3a29)}
.p2{background:radial-gradient(50% 70% at 70% 30%,#ffd9a0,transparent 70%),linear-gradient(160deg,#4d7d94 0%,#35574f 60%,#1f3a30 100%)}
.pghead{position:relative;border:1px solid var(--line);border-radius:10px;background:var(--card);overflow:hidden}
.plainhead{position:relative;height:56px;color:var(--acc)}.plainhead .topo{opacity:.18}
.banner{position:relative}.banner .photo{border-radius:0}
.banner .fade{position:absolute;inset:auto 0 0 0;height:60%;background:linear-gradient(to top,var(--card),transparent)}
.phtxt{padding:10px 12px;position:relative}.withbanner .phtxt{margin-top:-34px}
.phtxt h5{font:700 18px var(--head);letter-spacing:-.02em;margin-bottom:4px}
.fx{margin:6px 0 0;font-size:12px;color:var(--mute)}
@media (max-width:520px){main{padding:16px 12px 60px}.opt{padding:10px}.hero h5{font-size:20px}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`

const sections = [s1(), s2(), s3(), s4(), s5(), s6()]
const tocItems = [
  ['s1', 'Hero contrast', 'Light-mode secondary text on the photo hero'],
  ['s2', 'Dark chips', 'Making chips visible on cards'],
  ['s3', 'Accent balance', 'How much orange and cyan next to the green'],
  ['s4', 'Topographic lines', 'Procedural, real terrain or mixed'],
  ['s5', 'RSS feed', 'Fix, style, replace or remove'],
  ['s6', 'Pictures and emoji', 'Covers, emoji tiles and banners']
]
const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Step 13 · design options</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
<script>document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'</script>
<style>${css}</style>
</head>
<body>
<!-- Generated by scripts/design/step13/build.mjs; terrain defs come from docs/design/topo/*.svg. Contrast ratios are computed, not typed. -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
${defs}
</defs></svg>
<div class="topbar"><div class="row">
  <b>Step 13 · design options</b>
  <nav class="toc" aria-label="Sections">${tocItems.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
  <button id="theme" type="button" aria-pressed="false">Light / Dark</button>
</div></div>
<main>
  <h1>Step 13 design options</h1>
  <p class="intro">Six decisions, each with the current state first and options A/B/C (and D where relevant). Every section marks one option <span class="rec">Recommended</span>. The toggle at the top switches this page's own theme; mini-mockups that show both themes always show both. Contrast ratios are computed with the WCAG formula.</p>
  <ul class="tocbox">${tocItems.map(([id, t, d], i) => `<li><a href="#${id}">${i + 1}. ${t}</a><span>${d}</span></li>`).join('')}</ul>
  ${sections.join('\n')}
</main>
<script>
// Light/dark toggle for this review page only.
var btn=document.getElementById('theme');
function sync(){btn.setAttribute('aria-pressed',document.documentElement.dataset.theme==='light'?'true':'false');btn.textContent='Theme: '+(document.documentElement.dataset.theme==='light'?'Light':'Dark')+' (switch)'}
btn.addEventListener('click',function(){document.documentElement.dataset.theme=document.documentElement.dataset.theme==='light'?'dark':'light';sync()});
sync();
</script>
</body>
</html>
`
await writeFile(outFile, html)
console.log('wrote', outFile, (html.length / 1024).toFixed(0) + ' KB')
