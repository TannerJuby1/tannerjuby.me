import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer'
import type { ReactNode } from 'react'

import type { PdfModel, PdfRecipe } from './build.ts'
import { pdfColors } from './colors.ts'
import { groupKey } from './plan.ts'
import { photoBesideTitle, type PdfBlock } from './text.ts'

// One recipe per line break, never in the middle of a word.
Font.registerHyphenationCallback((word) => [word])

const { body: ink, title, muted: quiet, ember, rule } = pdfColors

// Why every text style names its own `fontSize` and `lineHeight`: react-pdf
// resolves a unitless `lineHeight` before the `fontSize` inherited from a
// parent is known. Set on the page it was resolved at 11 pt and inherited as
// points, so each child multiplied it again by its own size (a 34 pt title got
// a 15 pt line box and the next line was laid out on top of it); set on a text
// that inherits its size it is resolved against the default 18 pt (contents
// rows came out 25 pt tall instead of 15). So both always sit on the same style.
const lines = { fontSize: 11, lineHeight: 1.4 }

// The page number is a render-prop `Text` on a fixed element, which react-pdf
// lays out again on every page. Any `lineHeight` on it compounds from page to
// page (its box grew about 80 times per page, to 1e21 points by page 300, and
// pdfkit then threw "unsupported number"), so it has none and uses the default.
// The header uses points, which stay put.

// Page geometry (US Letter, 612 x 792 pt): the hairline border sits 28 pt in
// from every edge; the header and footer live between it and the text; the
// text keeps 64 pt at the sides and 76 pt at the top and bottom.
const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 11,
    color: ink,
    paddingTop: 76,
    paddingBottom: 76,
    paddingHorizontal: 64
  },
  border: {
    position: 'absolute',
    top: 28,
    left: 28,
    right: 28,
    bottom: 28,
    borderWidth: 0.75,
    borderStyle: 'solid',
    borderColor: ember
  },
  borderInner: {
    position: 'absolute',
    top: 34,
    left: 34,
    right: 34,
    bottom: 34,
    borderWidth: 0.5,
    borderStyle: 'solid',
    borderColor: rule
  },
  header: {
    position: 'absolute',
    top: 40,
    left: 64,
    right: 64,
    height: 14,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  headerBook: { fontSize: 8.5, lineHeight: '10pt', color: title },
  headerSection: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    lineHeight: '10pt',
    color: ember
  },
  footer: {
    position: 'absolute',
    bottom: 38,
    left: 64,
    right: 64
  },
  footerText: {
    textAlign: 'center',
    fontSize: 9,
    color: title
  },
  coverPage: {
    justifyContent: 'center',
    paddingHorizontal: 80
  },
  coverTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 38,
    lineHeight: 1.2,
    color: title,
    textAlign: 'center'
  },
  coverRule: {
    alignSelf: 'center',
    width: 64,
    height: 1.5,
    backgroundColor: rule,
    marginVertical: 22
  },
  coverSub: {
    fontSize: 16,
    lineHeight: 1.3,
    color: quiet,
    textAlign: 'center'
  },
  coverDate: {
    fontSize: 12,
    lineHeight: 1.3,
    color: quiet,
    textAlign: 'center',
    marginTop: 36
  },
  h1: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 24,
    lineHeight: 1.2,
    color: title,
    marginBottom: 14
  },
  contentsRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 3 },
  contentsGroup: {
    ...lines,
    maxWidth: 440,
    fontFamily: 'Helvetica-Bold',
    fontSize: 12,
    color: title,
    marginTop: 10
  },
  // `maxWidth` leaves room for the dots and the page number, and makes a long
  // title wrap at that width (a shrunk flex text keeps its full-width lines)
  contentsRecipe: { ...lines, maxWidth: 440, paddingLeft: 14 },
  leader: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 12,
    borderBottomWidth: 1,
    borderBottomStyle: 'dotted',
    borderBottomColor: quiet,
    marginHorizontal: 4,
    marginBottom: 4
  },
  contentsPage: { ...lines, width: 30, textAlign: 'right' },
  groupPage: { justifyContent: 'center', alignItems: 'center' },
  groupTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 46,
    lineHeight: 1.2,
    color: title,
    textAlign: 'center'
  },
  groupRule: {
    width: 64,
    height: 1.5,
    backgroundColor: rule,
    marginVertical: 18
  },
  groupCount: {
    fontSize: 13,
    lineHeight: 1.3,
    color: quiet,
    textAlign: 'center'
  },
  recipeHead: { flexDirection: 'row', justifyContent: 'space-between' },
  recipeHeadText: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  recipeTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 24,
    lineHeight: 1.2,
    color: title
  },
  from: {
    ...lines,
    fontFamily: 'Helvetica-Oblique',
    color: quiet,
    marginTop: 6
  },
  facts: { ...lines, color: quiet, marginTop: 2 },
  photo: {
    width: 150,
    height: 112,
    flexShrink: 0,
    objectFit: 'cover',
    marginLeft: 16
  },
  photoBelow: { marginTop: 14 },
  photoWide: { width: 150, height: 112, objectFit: 'cover' },
  section: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 14,
    lineHeight: 1.3,
    color: ember,
    marginTop: 18
  },
  groupLabel: { ...lines, fontFamily: 'Helvetica-Bold', marginTop: 8 },
  item: { flexDirection: 'row', marginTop: 3 },
  mark: { ...lines, width: 16 },
  // room for "100." (about 22 pt) and a gap; the text hangs after it
  markNumber: { ...lines, width: 28 },
  nested: { marginLeft: 16 },
  // `flex: 1` (basis 0), so the text wraps at the width left after the number
  // instead of being laid out full width and then squeezed
  itemText: { ...lines, flex: 1, minWidth: 0 },
  paragraph: { ...lines, marginTop: 6 },
  h2: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 13,
    lineHeight: 1.3,
    marginTop: 12
  },
  h3: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 12,
    lineHeight: 1.3,
    marginTop: 10
  },
  h4: { ...lines, fontFamily: 'Helvetica-BoldOblique', marginTop: 8 }
})

const headingStyle = { 2: styles.h2, 3: styles.h3, 4: styles.h4 } as const

// Drawn on every page (`fixed`, so on each page a long recipe runs onto): the
// hairline border, then the header (book left, section right) and the centred
// page number. The cover gets a double rule and neither header nor number.
function Frame({ book, section }: { book?: string; section?: string }) {
  return (
    <>
      <View fixed id='border' style={styles.border} />
      {book === undefined ? (
        <View fixed id='border-inner' style={styles.borderInner} />
      ) : (
        <>
          <View fixed style={styles.header}>
            <Text id='header-book' style={styles.headerBook}>
              {book}
            </Text>
            <Text id='header-section' style={styles.headerSection}>
              {section}
            </Text>
          </View>
          <View fixed style={styles.footer}>
            <Text
              id='page-number'
              style={styles.footerText}
              render={({ pageNumber }) => `${pageNumber}`}
            />
          </View>
        </>
      )}
    </>
  )
}

function Body({ blocks }: { blocks: PdfBlock[] }) {
  return blocks.map((block, index) => {
    if (block.type === 'heading') {
      return (
        <Text
          key={index}
          style={headingStyle[block.level]}
          minPresenceAhead={40}
        >
          {block.text}
        </Text>
      )
    }
    if (block.type === 'paragraph') {
      return (
        <Text key={index} style={styles.paragraph}>
          {block.text}
        </Text>
      )
    }

    let number = 0

    return (
      <View key={index}>
        {block.items.map((item, itemIndex) => {
          number += item.nested ? 0 : 1
          const mark = item.nested ? '–' : block.ordered ? `${number}.` : '•'

          return (
            <View
              key={itemIndex}
              style={[styles.item, item.nested ? styles.nested : {}]}
              wrap={false}
            >
              <Text
                style={
                  block.ordered && !item.nested
                    ? styles.markNumber
                    : styles.mark
                }
              >
                {mark}
              </Text>
              <Text style={styles.itemText}>{item.text}</Text>
            </View>
          )
        })}
      </View>
    )
  })
}

function Recipe({
  recipe,
  book,
  section
}: {
  recipe: PdfRecipe
  book: string
  section: string
}): ReactNode {
  // Beside the title, small, top right; a title that needs more than about
  // four lines in the narrower column puts the photo below the header instead.
  const beside = photoBesideTitle(recipe.title)
  const photo = recipe.cover ? (
    <Image
      style={beside ? styles.photo : styles.photoWide}
      src={{ data: Buffer.from(recipe.cover), format: 'jpg' }}
    />
  ) : null

  return (
    // `id` is how the renderer reports the page this recipe starts on.
    <Page size='LETTER' style={styles.page} id={recipe.id}>
      <View style={styles.recipeHead}>
        <View style={styles.recipeHeadText}>
          <Text style={styles.recipeTitle}>{recipe.title}</Text>
          {recipe.author ? (
            <Text style={styles.from}>From {recipe.author}</Text>
          ) : null}
          {recipe.facts ? (
            <Text style={styles.facts}>{recipe.facts}</Text>
          ) : null}
        </View>
        {recipe.cover && beside ? photo : null}
      </View>
      {recipe.cover && !beside ? (
        <View style={styles.photoBelow}>{photo}</View>
      ) : null}

      {recipe.ingredients.length > 0 ? (
        <View>
          <Text style={styles.section}>Ingredients</Text>
          {recipe.ingredients.map((section, sectionIndex) => (
            <View key={sectionIndex}>
              {section.group ? (
                <Text style={styles.groupLabel}>{section.group}</Text>
              ) : null}
              {section.lines.map((line, lineIndex) => (
                <View key={lineIndex} style={styles.item} wrap={false}>
                  <Text style={styles.mark}>•</Text>
                  <Text style={styles.itemText}>{line}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}

      {recipe.body.length > 0 ? (
        <View>
          <Text style={styles.section}>Instructions</Text>
          <Body blocks={recipe.body} />
        </View>
      ) : null}

      <Frame book={book} section={section} />
    </Page>
  )
}

export function CookbookDocument({
  model,
  onRender
}: {
  model: PdfModel
  onRender?: (params: unknown) => void
}) {
  return (
    <Document
      title={model.title}
      author='Tanner Juby'
      creator='tannerjuby.me'
      producer='tannerjuby.me'
      onRender={onRender}
    >
      <Page size='LETTER' style={[styles.page, styles.coverPage]}>
        <Text style={styles.coverTitle}>{model.title}</Text>
        <View id='cover-rule' style={styles.coverRule} />
        <Text style={styles.coverSub}>{model.subtitle}</Text>
        <Text style={styles.coverDate}>{model.date}</Text>
        <Frame />
      </Page>

      <Page size='LETTER' style={styles.page}>
        <Text style={styles.h1}>Contents</Text>
        {model.contents.map((entry, index) => (
          <View key={index} style={styles.contentsRow} wrap={false}>
            <Text
              style={
                entry.kind === 'group'
                  ? styles.contentsGroup
                  : styles.contentsRecipe
              }
            >
              {entry.label}
            </Text>
            <View style={styles.leader} />
            <Text style={styles.contentsPage}>{entry.page || ''}</Text>
          </View>
        ))}
        <Frame book={model.title} section='Contents' />
      </Page>

      {model.groups.flatMap((group) => [
        <Page
          key={group.type}
          size='LETTER'
          style={[styles.page, styles.groupPage]}
          id={groupKey(group.type)}
        >
          <Text style={styles.groupTitle}>{group.type}</Text>
          <View id='divider-rule' style={styles.groupRule} />
          <Text style={styles.groupCount}>
            {group.recipes.length === 1
              ? '1 recipe'
              : `${group.recipes.length} recipes`}
          </Text>
          <Frame book={model.title} section={group.type} />
        </Page>,
        ...group.recipes.map((recipe) => (
          <Recipe
            key={recipe.id}
            recipe={recipe}
            book={model.title}
            section={group.type}
          />
        ))
      ])}
    </Document>
  )
}
