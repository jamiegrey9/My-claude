// Draft ingredient lists for Order Up! Each ingredient exists once, with a tag (buy / check / pantry) and a supermarket aisle.
// Meals point to ingredients by name. "extras" add ingredients for a glaze/style or a meat-or-veg version.
// Run after build-seed.js: node build-ingredients.js
const fs = require('fs');
const path = require('path');
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';

const AISLES = {
  'Fruit & veg': ['onion', 'garlic', 'ginger', 'carrot', 'celery', 'red pepper', 'broccoli', 'cucumber', 'avocado', 'spring onion', 'lemon', 'lime', 'potatoes', 'new potatoes', 'sweet potatoes', 'kale', 'spinach', 'cherry tomatoes', 'courgette', 'aubergine', 'cauliflower', 'asparagus', 'green beans', 'mushrooms', 'butternut squash', 'cooked beetroot', 'rocket', 'lettuce', 'bean sprouts', 'parsnips', 'tomatoes', 'chilli', 'scotch bonnet', 'pak choi', 'cabbage', 'coriander', 'parsley', 'basil', 'mint', 'dill', 'sage', 'pomegranate seeds'],
  'Meat & fish': ['beef mince', 'beef strips', 'diced beef', 'diced lamb', 'lamb mince', 'chicken thighs', 'whole chicken', 'rotisserie chicken', 'beef joint', 'leg of lamb', 'chicken breast', 'chicken mince', 'chorizo', 'salmon fillets', 'cod fillets', 'hake fillets', 'king prawns', 'smoked haddock', 'white fish fillets'],
  'Dairy & chilled': ['milk', 'butter', 'double cream', 'soured cream', 'yoghurt', 'eggs', 'parmesan', 'mozzarella', 'cheddar', 'feta', 'goats cheese', 'tofu', 'fresh ravioli', 'gnocchi'],
  'Bakery': ['burger buns', 'tortilla wraps', 'pitta breads', 'crusty bread'],
  'Cupboard': ['rice', 'arborio rice', 'paella rice', 'spaghetti', 'pasta', 'lasagne sheets', 'rice noodles', 'noodles', 'reshteh noodles', 'couscous', 'red lentils', 'lentils', 'kidney beans', 'chickpeas', 'tinned tomatoes', 'coconut milk', 'stock cubes', 'flour', 'breadcrumbs', 'panko breadcrumbs', 'walnuts', 'flaked almonds', 'pumpkin seeds', 'peanuts', 'sugar', 'sesame seeds', 'prawn crackers'],
  'Spices & sauces': ['olive oil', 'vegetable oil', 'sesame oil', 'soy sauce', 'oyster sauce', 'fish sauce', 'rice vinegar', 'honey', 'maple syrup', 'tomato puree', 'worcestershire sauce', 'tahini', 'miso paste', 'gochujang', 'harissa', 'jerk paste', 'pomegranate molasses', 'kecap manis', 'teriyaki sauce', 'peri-peri sauce', 'mayonnaise', 'wholegrain mustard', 'salt', 'black pepper', 'cumin', 'paprika', 'smoked paprika', 'chilli flakes', 'turmeric', 'garam masala', 'curry powder', 'oregano', 'thyme', 'bay leaves', 'cinnamon', 'allspice', 'saffron', 'dried fenugreek', 'dried mint', 'dried limes'],
  'Frozen': ['peas', 'edamame', 'yorkshire puddings'],
};
// Tags: anything not listed is "buy" (fresh, bought for the recipe).
const CHECK = ['onion', 'garlic', 'ginger', 'lemon', 'lime', 'butter', 'eggs', 'milk', 'parmesan', 'tinned tomatoes', 'coconut milk', 'kidney beans', 'chickpeas', 'arborio rice', 'paella rice', 'lasagne sheets', 'reshteh noodles', 'panko breadcrumbs'];
const PANTRY = ['rice', 'spaghetti', 'pasta', 'rice noodles', 'noodles', 'couscous', 'red lentils', 'lentils', 'stock cubes', 'flour', 'breadcrumbs', 'walnuts', 'flaked almonds', 'pumpkin seeds', 'peanuts', 'sugar', 'sesame seeds',
  'olive oil', 'vegetable oil', 'sesame oil', 'soy sauce', 'oyster sauce', 'fish sauce', 'rice vinegar', 'honey', 'maple syrup', 'tomato puree', 'worcestershire sauce', 'tahini', 'miso paste', 'gochujang', 'harissa', 'jerk paste', 'pomegranate molasses', 'kecap manis', 'teriyaki sauce', 'peri-peri sauce', 'mayonnaise', 'wholegrain mustard',
  'salt', 'black pepper', 'cumin', 'paprika', 'smoked paprika', 'chilli flakes', 'turmeric', 'garam masala', 'curry powder', 'oregano', 'thyme', 'bay leaves', 'cinnamon', 'allspice', 'saffron', 'dried fenugreek', 'dried mint', 'dried limes'];

const CARB = ['rice', 'new potatoes', 'potatoes', 'sweet potatoes', 'pasta', 'noodles', 'couscous', 'crusty bread', 'rice noodles'];
const VEG = ['broccoli', 'green beans', 'edamame', 'peas', 'asparagus', 'kale', 'spinach', 'courgette', 'carrot', 'cauliflower', 'pak choi', 'cabbage', 'mushrooms', 'parsnips', 'cherry tomatoes', 'lettuce'];
// Meals where the carb/veg is chosen each time they are rolled.
const NEEDS_SIDES = ['Salmon', 'Cod', 'Hake', 'Chicken thighs', 'Burgers', 'Rotisserie chicken'];
const master = {};
for (const [aisle, names] of Object.entries(AISLES)) for (const n of names) {
  if (master[slug(n)]) throw new Error('duplicate ingredient ' + n);
  master[slug(n)] = {name: n, aisle, tag: PANTRY.includes(n) ? 'pantry' : CHECK.includes(n) ? 'check' : 'buy'};
}
const sidePatch = {};
for (const [role, list] of [['carb', CARB], ['veg', VEG]]) for (const n of list) { if (!master[slug(n)]) throw new Error('side for unknown ingredient ' + n); master[slug(n)].side = role; sidePatch[slug(n)] = {side: role}; }
for (const n of [...CHECK, ...PANTRY]) if (!master[slug(n)]) throw new Error('tag for unknown ingredient ' + n);

// Draft meals. Names must match the master list above.
const MEALS = {
  'Lasagna': ['beef mince', 'onion', 'carrot', 'celery', 'garlic', 'tinned tomatoes', 'tomato puree', 'lasagne sheets', 'milk', 'butter', 'flour', 'mozzarella', 'parmesan', 'oregano', 'olive oil'],
  'Chilli con carne': ['beef mince', 'onion', 'garlic', 'red pepper', 'kidney beans', 'tinned tomatoes', 'tomato puree', 'cumin', 'paprika', 'chilli flakes', 'rice', 'soured cream', 'coriander'],
  'Sticky beef rice': ['beef strips', 'rice', 'soy sauce', 'honey', 'garlic', 'ginger', 'spring onion', 'sesame oil', 'broccoli', 'chilli flakes'],
  'Bolognese': ['beef mince', 'onion', 'carrot', 'celery', 'garlic', 'tinned tomatoes', 'tomato puree', 'spaghetti', 'parmesan', 'oregano', 'olive oil'],
  'Pasta & meatballs': ['beef mince', 'breadcrumbs', 'eggs', 'parmesan', 'garlic', 'onion', 'tinned tomatoes', 'spaghetti', 'basil', 'olive oil'],
  'Stir fry beef': ['beef strips', 'red pepper', 'broccoli', 'carrot', 'garlic', 'ginger', 'soy sauce', 'oyster sauce', 'noodles', 'sesame oil', 'spring onion'],
  'Nasi goreng': ['rice', 'beef mince', 'eggs', 'garlic', 'onion', 'kecap manis', 'soy sauce', 'chilli', 'spring onion', 'cucumber', 'prawn crackers', 'vegetable oil'],
  'Jollof rice': ['rice', 'diced beef', 'tinned tomatoes', 'tomato puree', 'red pepper', 'scotch bonnet', 'onion', 'garlic', 'ginger', 'stock cubes', 'curry powder', 'thyme', 'bay leaves', 'vegetable oil'],
  'Salmon': ['salmon fillets', 'lemon', 'olive oil'],
  'Cod': ['cod fillets', 'lemon', 'butter', 'parsley'],
  'Hake': ['hake fillets', 'lemon', 'parsley', 'garlic', 'olive oil'],
  'Prawn & chorizo paella': ['paella rice', 'king prawns', 'chorizo', 'onion', 'garlic', 'red pepper', 'peas', 'smoked paprika', 'saffron', 'stock cubes', 'lemon', 'parsley', 'olive oil'],
  'Fish pie': ['white fish fillets', 'smoked haddock', 'salmon fillets', 'king prawns', 'milk', 'butter', 'flour', 'potatoes', 'peas', 'parsley', 'cheddar', 'lemon', 'eggs'],
  'Butter & parsley prawns': ['king prawns', 'butter', 'garlic', 'parsley', 'lemon', 'crusty bread', 'chilli flakes'],
  'Poke': ['rice', 'avocado', 'cucumber', 'edamame', 'carrot', 'spring onion', 'soy sauce', 'sesame seeds', 'rice vinegar', 'mayonnaise'],
  'Fesenjan': ['chicken thighs', 'walnuts', 'pomegranate molasses', 'onion', 'turmeric', 'cinnamon', 'rice', 'sugar', 'olive oil'],
  'Fajitas': ['chicken breast', 'red pepper', 'onion', 'tortilla wraps', 'cumin', 'paprika', 'soured cream', 'cheddar', 'lime', 'avocado', 'coriander'],
  'Gochujang coconut chicken': ['chicken thighs', 'gochujang', 'coconut milk', 'garlic', 'ginger', 'rice', 'spring onion', 'lime', 'soy sauce', 'honey', 'pak choi'],
  'Chicken thighs': ['chicken thighs', 'olive oil', 'lemon'],
  'Larb': ['chicken mince', 'onion', 'mint', 'coriander', 'lime', 'fish sauce', 'chilli flakes', 'rice', 'lettuce', 'spring onion'],
  'Pomegranate chicken': ['chicken thighs', 'pomegranate molasses', 'pomegranate seeds', 'couscous', 'flaked almonds', 'cinnamon', 'onion', 'mint', 'lemon'],
  'Ghormeh sabzi': ['diced lamb', 'kidney beans', 'dried fenugreek', 'parsley', 'coriander', 'spring onion', 'dried limes', 'onion', 'turmeric', 'rice', 'vegetable oil'],
  'Lamb pittas': ['lamb mince', 'pitta breads', 'yoghurt', 'cucumber', 'cherry tomatoes', 'onion', 'mint', 'cumin', 'cinnamon', 'harissa', 'lettuce'],
  'Jamaican curry': ['diced lamb', 'curry powder', 'scotch bonnet', 'onion', 'garlic', 'ginger', 'thyme', 'allspice', 'potatoes', 'carrot', 'coconut milk', 'rice', 'spring onion'],
  "Shepherd's pie": ['lamb mince', 'onion', 'carrot', 'celery', 'peas', 'tomato puree', 'worcestershire sauce', 'stock cubes', 'potatoes', 'butter', 'milk', 'cheddar', 'thyme', 'flour'],
  'Sweet potato kale salad': ['sweet potatoes', 'kale', 'chickpeas', 'feta', 'onion', 'tahini', 'lemon', 'olive oil', 'cumin', 'paprika', 'pumpkin seeds'],
  'Vietnamese noodle salad': ['rice noodles', 'carrot', 'cucumber', 'lettuce', 'mint', 'coriander', 'peanuts', 'lime', 'fish sauce', 'sugar', 'garlic', 'chilli', 'bean sprouts'],
  'Lentil daal': ['red lentils', 'onion', 'garlic', 'ginger', 'tinned tomatoes', 'coconut milk', 'turmeric', 'cumin', 'garam masala', 'chilli flakes', 'spinach', 'rice', 'lemon', 'coriander'],
  'Spring vegetable gnocchi': ['gnocchi', 'asparagus', 'peas', 'spinach', 'lemon', 'parmesan', 'butter', 'garlic', 'mint', 'double cream'],
  'Summer gnocchi': ['gnocchi', 'cherry tomatoes', 'courgette', 'basil', 'mozzarella', 'garlic', 'olive oil', 'parmesan'],
  'Sweet potato katsu': ['sweet potatoes', 'panko breadcrumbs', 'flour', 'eggs', 'rice', 'curry powder', 'onion', 'carrot', 'garlic', 'ginger', 'soy sauce', 'honey', 'vegetable oil', 'stock cubes', 'cucumber'],
  'Beetroot & goats cheese risotto': ['arborio rice', 'cooked beetroot', 'goats cheese', 'onion', 'garlic', 'stock cubes', 'butter', 'parmesan', 'thyme', 'walnuts', 'olive oil'],
  'Tomato, basil & mozzarella risotto': ['arborio rice', 'cherry tomatoes', 'mozzarella', 'basil', 'onion', 'garlic', 'stock cubes', 'butter', 'parmesan', 'olive oil'],
  'Aloo gobi': ['potatoes', 'cauliflower', 'onion', 'garlic', 'ginger', 'tinned tomatoes', 'turmeric', 'cumin', 'garam masala', 'chilli', 'coriander', 'vegetable oil', 'rice', 'lemon'],
  'Aash reshteh': ['reshteh noodles', 'kidney beans', 'chickpeas', 'lentils', 'spinach', 'parsley', 'coriander', 'dill', 'spring onion', 'onion', 'garlic', 'turmeric', 'yoghurt', 'dried mint', 'vegetable oil'],
  'Ravioli': ['fresh ravioli', 'cherry tomatoes', 'garlic', 'basil', 'parmesan', 'olive oil', 'rocket'],
  'Veggie moussaka': ['aubergine', 'potatoes', 'lentils', 'onion', 'garlic', 'tinned tomatoes', 'tomato puree', 'cinnamon', 'oregano', 'butter', 'flour', 'milk', 'parmesan', 'eggs', 'olive oil'],
  'Autumn vegetable pasta': ['pasta', 'butternut squash', 'mushrooms', 'kale', 'onion', 'garlic', 'sage', 'parmesan', 'olive oil', 'double cream', 'walnuts'],
};
// Meals added in the live app after launch (not in seed.json), so they are only written to the live database.
const ADDED = {
  'Burgers': ['beef mince', 'burger buns', 'cheddar', 'lettuce', 'tomatoes', 'onion', 'eggs', 'breadcrumbs', 'mayonnaise', 'olive oil'],
  'Mushroom risotto': ['arborio rice', 'mushrooms', 'onion', 'garlic', 'stock cubes', 'butter', 'parmesan', 'thyme', 'olive oil'],
  'Roast beef': ['beef joint', 'potatoes', 'carrot', 'parsnips', 'broccoli', 'yorkshire puddings', 'stock cubes', 'flour', 'olive oil'],
  'Roast chicken': ['whole chicken', 'potatoes', 'carrot', 'parsnips', 'broccoli', 'lemon', 'garlic', 'stock cubes', 'flour', 'butter', 'thyme', 'olive oil'],
  'Roast Lamb': ['leg of lamb', 'potatoes', 'carrot', 'parsnips', 'broccoli', 'garlic', 'mint', 'stock cubes', 'flour', 'olive oil'],
  'Rotisserie chicken': ['rotisserie chicken', 'lettuce', 'cherry tomatoes', 'lemon', 'olive oil'],
  'Sweet potato curry': ['sweet potatoes', 'onion', 'garlic', 'ginger', 'coconut milk', 'tinned tomatoes', 'chickpeas', 'curry powder', 'spinach', 'rice', 'coriander', 'vegetable oil'],
};
// Extras, keyed by the glaze/style name or the meat/veg version name on the meal.
const EXTRAS = {
  'Salmon': {'Jerk': ['jerk paste', 'lime'], 'Miso & maple': ['miso paste', 'maple syrup', 'soy sauce', 'ginger'], 'Teriyaki': ['teriyaki sauce', 'sesame seeds', 'spring onion'], 'Honey mustard & dill': ['honey', 'wholegrain mustard', 'dill'], 'Chilli lime': ['chilli', 'lime', 'honey', 'coriander']},
  'Chicken thighs': {'Jerk': ['jerk paste', 'lime'], 'Honey, garlic & soy': ['honey', 'soy sauce', 'garlic'], 'Harissa & lemon': ['harissa', 'lemon', 'yoghurt'], 'Peri-peri': ['peri-peri sauce', 'lemon'], 'Miso & maple': ['miso paste', 'maple syrup', 'soy sauce', 'ginger']},
  'Poke': {'Salmon': ['salmon fillets'], 'Tofu': ['tofu']},
  'Vietnamese noodle salad': {'Prawn': ['king prawns'], 'Tofu': ['tofu']},
};

const ids = new Set(Object.keys(master));
const check = (meal, list) => list.forEach(n => { if (!ids.has(slug(n))) throw new Error(`${meal}: unknown ingredient "${n}"`); });
const out = path.join(__dirname, 'docs-ing');
fs.mkdirSync(out, {recursive: true});
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
const mealIds = new Set(seed.filter(d => d[0] === 'meals').map(d => d[1]));
const mealDocs = {};
for (const [name, list] of Object.entries(MEALS)) {
  const id = slug(name);
  if (!mealIds.has(id)) throw new Error('no meal for ' + name);
  check(name, list);
  const doc = {ing: list};
  if (NEEDS_SIDES.includes(name)) doc.needsSides = true;
  if (EXTRAS[name]) { for (const v of Object.values(EXTRAS[name])) check(name, v); doc.extras = EXTRAS[name]; }
  mealDocs[id] = doc;
  fs.writeFileSync(path.join(out, `meal--${id}.json`), JSON.stringify(doc));
}
for (const [name, list] of Object.entries(ADDED)) {
  check(name, list);
  const id = slug(name), doc = {ing: list}; if (NEEDS_SIDES.includes(name)) doc.needsSides = true; mealDocs[id] = doc;
  fs.writeFileSync(path.join(out, `meal--${id}.json`), JSON.stringify(doc));
}
const missing = [...mealIds].filter(id => !mealDocs[id]);
if (missing.length) throw new Error('meals without ingredients: ' + missing.join(', '));
fs.writeFileSync(path.join(out, 'ingr--main.json'), JSON.stringify({items: master}));
fs.writeFileSync(path.join(out, 'ingr--sides.json'), JSON.stringify({items: sidePatch}));
// Patch the local test seed so the app can be tested offline.
const lp = path.join(__dirname, 'local-seed.json');
const local = JSON.parse(fs.readFileSync(lp, 'utf8'));
for (const [id, doc] of Object.entries(mealDocs)) if (local['meals/' + id]) Object.assign(local['meals/' + id], doc);
local['ingr/main'] = {items: master};
fs.writeFileSync(lp, JSON.stringify(local));
const used = new Set(Object.values(MEALS).flat().concat(Object.values(ADDED).flat()).concat(Object.values(EXTRAS).flatMap(e => Object.values(e).flat())).map(slug));
const unused = [...ids].filter(i => !used.has(i));
const tags = Object.values(master).reduce((a, m) => (a[m.tag] = (a[m.tag] || 0) + 1, a), {});
console.log(`${Object.keys(master).length} ingredients`, tags, `| ${Object.keys(mealDocs).length} meals | unused: ${unused.join(', ') || 'none'}`);
