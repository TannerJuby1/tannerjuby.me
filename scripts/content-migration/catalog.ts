// One-off migration helper (delete after cutover): maps the free-text item of an
// ingredient line to a canonical catalog ingredient. Words that describe
// preparation or state ("melted", "cold", "finely chopped") are not part of the
// ingredient; they are returned so the caller can keep them in the line's note.

export const categories = [
  'Dairy & eggs',
  'Produce',
  'Meat & fish',
  'Baking & pantry',
  'Spices & seasonings',
  'Sauces & condiments',
  'Other'
] as const
export type Category = (typeof categories)[number]

export interface Canonical {
  name: string
  // Which kind of the base ingredient, reading before its name ("coarse" salt).
  variant?: string
  // Preparation or state words removed from the name (go into the line note).
  dropped: string[]
}

const modifiers = new Set([
  'diced',
  'minced',
  'chopped',
  'sliced',
  'shredded',
  'grated',
  'melted',
  'softened',
  'cooled',
  'cubed',
  'peeled',
  'crumbled',
  'quartered',
  'fresh',
  'freshly',
  'finely',
  'roughly',
  'thinly',
  'lukewarm',
  'warm',
  'cold',
  'very',
  'ripe',
  'packed',
  'boiling',
  'toasted',
  'cooked',
  'frozen',
  'additional',
  'large',
  'small',
  'medium',
  'pure',
  'full-fat',
  'low-sodium',
  'reduced-sodium',
  'lean',
  'thick',
  'thick-cut',
  'meaty',
  'boneless',
  'skinless',
  'bone-in',
  'prepared',
  'cut',
  'reserved',
  'remaining',
  'drained',
  'baby',
  'unbaked',
  'whole',
  'plain',
  'dry-roasted'
])

// Canned or jarred products keep these words: diced tomatoes are not tomatoes.
const productWords = new Set(['diced', 'sliced', 'crushed', 'cut'])

const irregularEntries = {
  leaves: 'leaf',
  loaves: 'loaf',
  tomatoes: 'tomato',
  potatoes: 'potato',
  berries: 'berry',
  cherries: 'cherry',
  halves: 'half',
  molasses: 'molasses',
  hummus: 'hummus',
  asparagus: 'asparagus',
  couscous: 'couscous',
  lentils: 'lentil',
  oats: 'oats',
  noodles: 'noodle',
  peas: 'pea',
  beans: 'bean',
  chives: 'chive',
  ribs: 'rib',
  stalks: 'stalk',
  cloves: 'clove',
  fillets: 'fillet',
  flakes: 'flake',
  seeds: 'seed',
  chips: 'chip',
  sprinkles: 'sprinkles',
  pieces: 'piece'
}

const irregular = new Map<string, string>(Object.entries(irregularEntries))

function singular(word: string): string {
  const known = irregular.get(word)
  if (known) return known
  if (word.length > 3 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (/(ss|us|is)$/.test(word)) return word
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1)
  return word
}

// Merge table: variant (as produced by the rules above) -> catalog name.
// Distinctions that change what you buy stay separate (unsalted vs salted
// butter, kosher vs sea salt, bread vs all-purpose flour). Table salt is just
// "salt" (owner decision).
const synonymsEntries = {
  'active starter': 'sourdough starter',
  'active sourdough starter': 'sourdough starter',
  'sourdough starter discard': 'sourdough discard',
  'baby yellow potato': 'potato',
  'yellow potato': 'potato',
  'bacon slice': 'bacon',
  cheddar: 'cheddar cheese',
  'sharp cheddar cheese': 'cheddar cheese',
  asiago: 'asiago cheese',
  parmesan: 'parmesan cheese',
  'parmigiano cheese': 'parmesan cheese',
  'pecorino romano and parmigiano': 'pecorino romano',
  'pecorino romano': 'pecorino romano cheese',
  feta: 'feta cheese',
  'cotija cheese': 'cotija cheese',
  'chicken stock': 'chicken broth',
  'vegetable stock': 'vegetable broth',
  'chicken broth made with better than bouillon': 'chicken broth',
  'beef bouillon': 'beef broth',
  stock: 'stock',
  'green chile': 'green chile',
  'chile pepper': 'chile pepper',
  'flaky salt': 'flaky sea salt',
  'yellow cream-style corn': 'cream-style corn',
  cornflake: 'cornflakes',
  'dark stout': 'stout',
  'dark ale': 'ale',
  'dry breadcrumb': 'breadcrumbs',
  'dried herb': 'dried herbs',
  'edamame bean': 'edamame',
  'pasteurized egg': 'egg',
  'flat-leaf parsley': 'parsley',
  'frank redhot original': 'hot sauce',
  'garlic clove': 'garlic',
  'golden whole-wheat flour': 'whole-wheat flour',
  'whole-wheat flour': 'whole-wheat flour',
  'plain greek yogurt': 'greek yogurt',
  scallion: 'green onion',
  'ground black pepper': 'black pepper',
  pepper: 'black pepper',
  'ground cinnamon': 'cinnamon',
  'ground cumin': 'cumin',
  'ground clove': 'ground cloves',
  'ground mustard': 'mustard powder',
  jalapeno: 'jalapeno',
  'libby pumpkin': 'pumpkin puree',
  'pumpkin pur e': 'pumpkin puree',
  'white granulated sugar': 'granulated sugar',
  'mashed potato': 'mashed potatoes',
  'mixed vegetable': 'mixed vegetables',
  'mushroom stem and piece': 'mushroom',
  oil: 'cooking oil',
  pea: 'peas',
  'snow pea': 'snow peas',
  pecan: 'pecans',
  'pecan half': 'pecans',
  'pecan piece': 'pecans',
  walnut: 'walnuts',
  'kidney bean': 'kidney beans',
  'red kidney bean': 'kidney beans',
  'pinto bean': 'pinto beans',
  'pork and bean': 'pork and beans',
  'poppy seed': 'poppy seeds',
  'red pepper flake': 'red pepper flakes',
  'savoiardi ladyfinger': 'ladyfingers',
  'semi-sweet chocolate chip': 'semi-sweet chocolate chips',
  's b golden curry japanese curry mix': 'golden curry mix',
  'sun-dried tomato in oil': 'sun-dried tomatoes',
  'taco shell': 'taco shells',
  'taj n seasoning': 'tajin seasoning',
  '9-inch deep-dish pie crust': 'pie crust',
  'diced green chile': 'diced green chiles',
  'diced chile pepper': 'diced chile peppers',
  'diced jalapeno': 'diced jalapenos',
  'pecorino romano cheese': 'pecorino romano cheese',
  'whole buttermilk': 'buttermilk',
  'whole-wheat phyllo dough': 'phyllo dough',
  'diced tomato': 'diced tomatoes',
  'crushed tomato': 'crushed tomatoes',
  'sliced mushroom': 'sliced mushrooms',
  'green bean': 'green beans',
  'cut green bean': 'green beans',
  'chinese noodle': 'chinese noodles',
  blueberry: 'blueberries',
  banana: 'banana',
  'cod fillet': 'cod fillets',
  'salmon fillet': 'salmon fillets',
  'celery rib': 'celery',
  'celery stalk': 'celery',
  'beef short rib': 'beef short ribs',
  'pork chop': 'pork chops',
  'chicken breast': 'chicken breasts',
  'chicken thigh': 'chicken thighs',
  'egg noodle': 'egg noodles',
  biscuit: 'canned biscuits',
  'bay leaf': 'bay leaves',
  'chipotle pepper in adobo sauce': 'chipotle peppers in adobo sauce',
  'cheese tortellini': 'cheese tortellini',
  ricotta: 'ricotta cheese',
  mascarpone: 'mascarpone cheese',
  'cottage cheese': 'cottage cheese'
}

const synonyms = new Map<string, string>(Object.entries(synonymsEntries))

// Variant -> parent, so "everything with butter" can include unsalted butter.
const parentsEntries = {
  'unsalted butter': 'butter',
  'salted butter': 'butter',
  'coarse salt': 'salt',
  'brown sugar': 'sugar',
  'powdered sugar': 'sugar',
  'all-purpose flour': 'flour',
  'bread flour': 'flour',
  'whole-wheat flour': 'flour',
  'rice flour': 'flour',
  'durum wheat flour': 'flour',
  'olive oil': 'cooking oil',
  'canola oil': 'cooking oil',
  'vegetable oil': 'cooking oil',
  'whole milk': 'milk',
  'evaporated milk': 'milk',
  'heavy cream': 'cream',
  'cheddar cheese': 'cheese',
  'parmesan cheese': 'cheese',
  'feta cheese': 'cheese',
  'asiago cheese': 'cheese',
  'pecorino romano cheese': 'cheese',
  'cotija cheese': 'cheese',
  'cottage cheese': 'cheese',
  'ricotta cheese': 'cheese',
  'mascarpone cheese': 'cheese',
  'cream cheese': 'cheese',
  'blue cheese dressing': 'salad dressing',
  'ranch dressing': 'salad dressing',
  'apple cider vinegar': 'vinegar',
  'rice vinegar': 'vinegar',
  'red wine vinegar': 'vinegar',
  'white vinegar': 'vinegar',
  'dark soy sauce': 'soy sauce',
  'light soy sauce': 'soy sauce',
  'chicken broth': 'broth',
  'beef broth': 'broth',
  'vegetable broth': 'broth',
  'greek yogurt': 'yogurt',
  'egg yolk': 'egg',
  'kidney beans': 'beans',
  'pinto beans': 'beans',
  'pork and beans': 'beans',
  'diced tomatoes': 'tomato',
  'crushed tomatoes': 'tomato'
}

export const parents = new Map<string, string>(Object.entries(parentsEntries))

// Order matters: the first match wins, so specific phrases come first.
// Variants that only describe texture, grind, grade, colour or form are not
// separate ingredients: the line keeps the kind ("coarse") and the catalog keeps
// the base (Salt). Different products stay separate (unsalted vs salted butter,
// powdered vs granulated sugar, bread vs all-purpose flour).
const variantEntries = {
  'kosher salt': ['salt', 'kosher'],
  'sea salt': ['salt', 'sea'],
  'fine sea salt': ['salt', 'fine sea'],
  'flaky sea salt': ['salt', 'flaky sea'],
  'coarse salt': ['salt', 'coarse'],
  'table salt': ['salt', 'table'],
  'granulated sugar': ['sugar', 'granulated'],
  'coarse sugar': ['sugar', 'coarse'],
  'dark brown sugar': ['brown sugar', 'dark'],
  'light brown sugar': ['brown sugar', 'light'],
  'red bell pepper': ['bell pepper', 'red'],
  'green bell pepper': ['bell pepper', 'green'],
  'yellow onion': ['onion', 'yellow'],
  'red onion': ['onion', 'red'],
  'light corn syrup': ['corn syrup', 'light'],
  'ice water': ['water', 'ice'],
  'instant yeast': ['yeast', 'instant'],
  'active dry yeast': ['yeast', 'active dry']
} satisfies Record<string, [base: string, variant: string]>
const variants = new Map<string, [string, string]>(
  Object.entries(variantEntries)
)

const categoryRules: Array<[RegExp, Category]> = [
  [
    /\b(broth|stock|bouillon|soup|noodles|tortellini|peanut butter|cream-style corn|lentil|beans?|baking powder|baking soda|cocoa powder|cornmeal|cornstarch|cornflakes)\b/,
    'Baking & pantry'
  ],
  [/\b(relish)\b/, 'Sauces & condiments'],
  [
    /\b(salt|black pepper|red pepper flakes|paprika|cumin|cinnamon|oregano|thyme|ground cloves|ground ginger|bay leaves|dill|seasoning|dried herbs|powder|curry mix)\b/,
    'Spices & seasonings'
  ],
  [
    /\b(dressing|sauce|ketchup|vinegar|relish|pesto|oil|mustard|juice|jam|syrup)\b/,
    'Sauces & condiments'
  ],
  [
    /\b(chicken|beef|pork|bacon|bison|salmon|cod|halibut|sausage|guanciale|ribs|roast|thighs|breasts)\b/,
    'Meat & fish'
  ],
  [
    /\b(butter|milk|cream|cheese|yogurt|egg|buttermilk|half-and-half|margarine|ricotta|mascarpone|feta|cheddar|parmesan|asiago|pecorino|cotija|cottage)\b/,
    'Dairy & eggs'
  ],
  [
    /\b(garlic|onion|shallot|leek|carrot|celery|potato|tomato|spinach|kale|cabbage|lemon|lime|mango|apple|banana|blueberries|avocado|cucumber|cauliflower|mushroom|peas?|corn|jalapeno|chiles?|bell pepper|edamame|parsley|cilantro|basil|vegetables|zest|pumpkin)/,
    'Produce'
  ],
  [
    /\b(flour|sugar|baking|yeast|cornmeal|cornstarch|cornflakes|oats|breadcrumbs|panko|honey|vanilla|extract|chocolate|cocoa|shortening|pasta|rice|dough|crust|biscuits|ladyfingers|tortilla|taco|sourdough|poppy|walnuts|pecans|sprinkles|phyllo)\b/,
    'Baking & pantry'
  ]
]

export function categoryOf(name: string): Category {
  for (const [pattern, category] of categoryRules)
    if (pattern.test(name)) return category
  return 'Other'
}

export function canonicalize(item: string, unit?: string): Canonical {
  const canned = unit === 'can' || unit === 'jar' || unit === 'package'
  const tokens = item
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replaceAll(/['’]s\b/g, 's')
    .replaceAll(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

  const dropped: string[] = []
  const kept: string[] = []
  const isDropped = (token: string | undefined) =>
    token !== undefined &&
    modifiers.has(token) &&
    tokens.length > 1 &&
    !(canned && productWords.has(token))
  tokens.forEach((token, index) => {
    if (isDropped(token)) dropped.push(token)
    // "melted and cooled butter": the "and" joins two dropped words
    else if (
      token === 'and' &&
      isDropped(tokens[index - 1]) &&
      isDropped(tokens[index + 1])
    )
      return
    else kept.push(singular(token))
  })

  const rawName = kept.join(' ')
  const name = synonyms.get(rawName) ?? rawName
  const folded = variants.get(name)
  return { name: folded?.[0] ?? name, variant: folded?.[1], dropped }
}

const aliasesEntries = {
  'green onion': ['scallion', 'spring onion'],
  'parmesan cheese': ['parmigiano', 'parmigiano-reggiano'],
  'pumpkin puree': ['canned pumpkin'],
  cilantro: ['coriander'],
  'powdered sugar': ['confectioners sugar', 'icing sugar'],
  sugar: ['white sugar', 'cane sugar', 'granulated sugar'],
  'baking soda': ['bicarbonate of soda'],
  'heavy cream': ['heavy whipping cream', 'whipping cream'],
  'all-purpose flour': ['plain flour', 'ap flour'],
  'sourdough discard': ['starter discard'],
  cornstarch: ['cornflour'],
  'red pepper flakes': ['crushed red pepper', 'chili flakes']
}

const aliases = new Map<string, string[]>(Object.entries(aliasesEntries))

const displayEntries = {
  'greek yogurt': 'Greek yogurt',
  'worcestershire sauce': 'Worcestershire sauce',
  'tajin seasoning': 'Tajín seasoning',
  'bbq sauce': 'BBQ sauce',
  'french-fried onion': 'French-fried onions',
  'pumpkin puree': 'Pumpkin purée',
  'spicy italian chicken sausage': 'Spicy Italian chicken sausage',
  'spicy italian pork sausage': 'Spicy Italian pork sausage',
  'condensed french onion soup': 'Condensed French onion soup',
  'chinese noodles': 'Chinese noodles',
  'pecorino romano cheese': 'Pecorino Romano cheese',
  'pecorino romano': 'Pecorino Romano',
  'diced jalapenos': 'Diced jalapeños',
  jalapeno: 'Jalapeño',
  'golden curry mix': 'Golden Curry mix',
  'cotija cheese': 'Cotija cheese'
}

const display = new Map<string, string>(Object.entries(displayEntries))

export function displayName(name: string): string {
  return display.get(name) ?? name.charAt(0).toUpperCase() + name.slice(1)
}

export interface CatalogEntry {
  name: string
  category: Category
  parent?: string
  aliases: string[]
}

// Every canonical name used by the lines, plus the parents they point to.
export function buildCatalog(names: Iterable<string>): CatalogEntry[] {
  const all = new Set(names)
  // A Set visits entries added during iteration, so chains (dark brown sugar -> brown sugar -> sugar) resolve.
  for (const name of all) {
    const parent = parents.get(name)
    if (parent) all.add(parent)
  }

  return [...all]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      name: displayName(name),
      category: categoryOf(name),
      parent: parents.has(name) ? displayName(parents.get(name)!) : undefined,
      aliases: aliases.get(name) ?? []
    }))
}
