import assert from 'node:assert/strict'
import test from 'node:test'

import type { Block, RichRun } from '../notion/blocks.ts'
import type { Ingredient, RecipeLine } from '../notion/types.ts'
import {
  bodyBlocks,
  ingredientTexts,
  pdfSafe,
  photoBesideTitle
} from './text.ts'
import { linesForRecipe } from '../recipes/ingredients.ts'

const run = (text: string, extra: Partial<RichRun> = {}): RichRun => ({
  text,
  ...extra
})

test('pdfSafe turns the fractions Helvetica lacks into digits', () => {
  assert.equal(pdfSafe('1 ⅛ cup'), '1 1/8 cup')
  assert.equal(pdfSafe('⅓ ⅔ ⅜ ⅝ ⅞'), '1/3 2/3 3/8 5/8 7/8')
  assert.equal(pdfSafe('1⅓ cups'), '1 1/3 cups')
})

test('pdfSafe keeps what Helvetica has', () => {
  const kept = '¼ ½ ¾ 350° – — ’ “ ” é ñ'

  assert.equal(pdfSafe(kept), kept)
})

test('pdfSafe drops emoji and other glyphs outside WinAnsi, never a box', () => {
  assert.equal(pdfSafe('Cookies 🍪 and milk'), 'Cookies and milk')
  assert.equal(pdfSafe('Rice → done ✓'), 'Rice done')
  assert.equal(pdfSafe('日本'), '')
})

test('bodyBlocks keeps headings, paragraphs and lists, as plain text', () => {
  const blocks: Block[] = [
    { type: 'heading', level: 2, runs: [run('Steps')] },
    { type: 'paragraph', runs: [run('Mix '), run('well', { bold: true })] },
    {
      type: 'list',
      ordered: true,
      items: [
        { runs: [run('Preheat to 350°')], children: [] },
        {
          runs: [run('Bake')],
          children: [
            {
              type: 'list',
              ordered: false,
              items: [{ runs: [run('until golden')], children: [] }]
            },
            { type: 'paragraph', runs: [run('Watch it.')] }
          ]
        }
      ]
    }
  ]

  assert.deepEqual(bodyBlocks(blocks), [
    { type: 'heading', level: 2, text: 'Steps' },
    { type: 'paragraph', text: 'Mix well' },
    {
      type: 'list',
      ordered: true,
      items: [
        { text: 'Preheat to 350°', nested: false },
        { text: 'Bake', nested: false },
        { text: 'until golden', nested: true },
        { text: 'Watch it.', nested: true }
      ]
    }
  ])
})

test('bodyBlocks clamps heading levels to 2..4', () => {
  const blocks: Block[] = [
    { type: 'heading', level: 1, runs: [run('A')] },
    { type: 'heading', level: 3, runs: [run('B')] }
  ]

  assert.deepEqual(
    bodyBlocks(blocks).map((block) => block.type === 'heading' && block.level),
    [2, 3]
  )
})

test('bodyBlocks never lets a link, image, file or bookmark through', () => {
  const blocks: Block[] = [
    {
      type: 'paragraph',
      runs: [run('See here', { href: 'https://www.notion.so/secret' })]
    },
    { type: 'image', src: '/media/block/abc/sig', caption: [run('cap')] },
    { type: 'file', src: '/media/block/abc/sig', name: 'x.pdf', caption: [] },
    { type: 'bookmark', url: 'https://example.com', caption: [] },
    { type: 'columns', columns: [{ ratio: 1, blocks: [] }] },
    { type: 'divider' },
    { type: 'unsupported', blockType: 'table' }
  ]
  const result = bodyBlocks(blocks)

  assert.deepEqual(result, [{ type: 'paragraph', text: 'See here' }])
  assert.doesNotMatch(JSON.stringify(result), /http|notion|media/)
})

test("bodyBlocks drops a leading 'Instructions' heading, the document prints its own", () => {
  const heading = (text: string, level: 1 | 2 | 3 | 4 = 2): Block => ({
    type: 'heading',
    level,
    runs: [run(text)]
  })
  const step: Block = { type: 'paragraph', runs: [run('Mix.')] }

  for (const written of ['Instructions', ' instructions ', 'INSTRUCTIONS']) {
    assert.deepEqual(bodyBlocks([heading(written), step]), [
      { type: 'paragraph', text: 'Mix.' }
    ])
  }
  // only a heading that is the first block goes: here it comes after other content
  assert.deepEqual(
    bodyBlocks([step, heading('Alterations'), heading('Instructions', 3)]),
    [
      { type: 'paragraph', text: 'Mix.' },
      { type: 'heading', level: 2, text: 'Alterations' },
      { type: 'heading', level: 3, text: 'Instructions' }
    ]
  )
})

test("bodyBlocks keeps other leading headings and a second 'Instructions' heading", () => {
  const blocks: Block[] = [
    { type: 'heading', level: 2, runs: [run('Instructions')] },
    { type: 'paragraph', runs: [run('Mix.')] },
    { type: 'heading', level: 2, runs: [run('Alterations')] },
    { type: 'heading', level: 3, runs: [run('Ingredients')] },
    { type: 'heading', level: 3, runs: [run('Instructions')] }
  ]

  assert.deepEqual(bodyBlocks(blocks), [
    { type: 'paragraph', text: 'Mix.' },
    { type: 'heading', level: 2, text: 'Alterations' },
    { type: 'heading', level: 3, text: 'Ingredients' },
    { type: 'heading', level: 3, text: 'Instructions' }
  ])
  assert.deepEqual(
    bodyBlocks([{ type: 'heading', level: 2, runs: [run('Notes')] }]),
    [{ type: 'heading', level: 2, text: 'Notes' }]
  )
})

test('bodyBlocks skips blocks with no text', () => {
  assert.deepEqual(
    bodyBlocks([
      { type: 'paragraph', runs: [] },
      { type: 'paragraph', runs: [run('  ')] }
    ]),
    []
  )
})

const ingredient = (id: string, name: string): Ingredient => ({
  id,
  name,
  category: '',
  aliases: []
})

const line = (id: string, over: Partial<RecipeLine>): RecipeLine => ({
  id,
  recipeId: 'r1',
  ingredientId: 'i1',
  group: '',
  order: 0,
  variant: '',
  note: '',
  scales: true,
  alternative: false,
  raw: '',
  ...over
})

test('ingredientTexts gives the 1x text per line, with group labels', () => {
  const ingredients = new Map([
    ['flour', ingredient('flour', 'Flour')],
    ['butter', ingredient('butter', 'Butter')],
    ['salt', ingredient('salt', 'Salt')]
  ])
  const lines = [
    line('a', {
      ingredientId: 'flour',
      group: 'Dry',
      order: 1,
      quantity: 1.125,
      unit: 'cup'
    }),
    line('b', {
      ingredientId: 'butter',
      group: 'Wet',
      order: 2,
      quantity: 2,
      unit: 'tbsp',
      note: 'softened; cubed'
    }),
    line('c', {
      ingredientId: 'salt',
      group: 'Dry',
      order: 3,
      scales: false,
      alternative: true
    })
  ]
  const resolved = linesForRecipe('r1', lines, ingredients)

  assert.deepEqual(ingredientTexts(resolved), [
    { group: 'Dry', lines: ['1 1/8 cups flour', 'or salt'] },
    { group: 'Wet', lines: ['2 tbsp butter, softened, cubed'] }
  ])
})

test('a photo sits beside the title unless the title needs more than four lines', () => {
  // the text column beside a 150 pt photo is about 318 pt wide, 24 pt bold
  for (const title of [
    'Pie',
    'Dinner Rolls',
    'Pasta with Mushrooms, Shrimp & Alfredo Sauce',
    'Sourdough Blueberry Lemon Poppy Seed Muffins',
    'Hoisin Glazed Pork Chops with Teriyaki Lentils'
  ]) {
    assert.equal(photoBesideTitle(title), true, title)
  }
  assert.equal(photoBesideTitle('Word '.repeat(30).trim()), false)
  assert.equal(
    photoBesideTitle(
      'The Absolutely Complete and Unabridged Grandmother Juby Family Reunion Sunday Supper Pot Roast with Carrots, Potatoes and Gravy'
    ),
    false
  )
})
